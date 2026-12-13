package in.iiitd.anthropod;

import com.fasterxml.jackson.databind.*;
import com.github.benmanes.caffeine.cache.*;
import jakarta.servlet.http.*;
import java.time.Duration;
import java.util.*;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
class Api {
  private final Accounts accounts;
  private final Rules rules;
  private final ObjectMapper json;
  private final AccessTrail trail;
  private final JdbcTemplate db;
  private final Cache<String, JsonNode> reference =
      Caffeine.newBuilder().maximumSize(4).expireAfterWrite(Duration.ofMinutes(1)).build();

  Api(Accounts accounts, Rules rules, ObjectMapper json, AccessTrail trail, JdbcTemplate db) {
    this.accounts = accounts;
    this.rules = rules;
    this.json = json;
    this.trail = trail;
    this.db = db;
  }

  @GetMapping("/api/placement/admin/access-events")
  ResponseEntity<?> audit(
      @AuthenticationPrincipal Jwt token,
      HttpServletRequest req,
      @RequestParam(defaultValue = "0") long before)
      throws Exception {
    var user = accounts.current(token, req);
    if (!user.role().equals("super_admin")) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    var rows =
        db.queryForList(
            "select"
                + " id,request_id,occurred_at,actor_id,role,method,resource,status,event,manifest::text"
                + " from anthropod_auth.access_events where id<? order by id desc limit 100",
            before <= 0 ? Long.MAX_VALUE : before);
    trail.release(req, 200, json.valueToTree(rows));
    return ResponseEntity.ok(rows);
  }

  ResponseEntity<?> handle(HttpServletRequest req, @AuthenticationPrincipal Jwt token)
      throws Exception {
    var actor = accounts.current(token, req);
    if (actor.pending())
      return ResponseEntity.status(403).body(Map.of("error", "Activate your account first"));
    var path = req.getRequestURI();
    var files = new ArrayList<MultipartFile>();
    var uploads = new ArrayList<Map<String, Object>>();
    var params = new HashMap<String, Object>();
    req.getParameterMap().forEach((k, v) -> params.put(k, v.length == 1 ? v[0] : v));
    Object body = Map.of();
    if (req instanceof MultipartHttpServletRequest parts) {
      body = params;
      for (var entry : parts.getMultiFileMap().entrySet())
        for (var f : entry.getValue()) {
          uploads.add(
              Map.of(
                  "index",
                  files.size(),
                  "fieldname",
                  entry.getKey(),
                  "size",
                  f.getSize(),
                  "originalname",
                  Objects.toString(f.getOriginalFilename(), "file"),
                  "mimetype",
                  Objects.toString(f.getContentType(), "")));
          files.add(f);
        }
    } else if (req.getContentType() != null
        && req.getContentType().startsWith("application/json")) {
      byte[] bytes = req.getInputStream().readNBytes(2097153);
      if (bytes.length > 2097152) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE);
      if (bytes.length > 0)
        try {
          body = json.readTree(bytes);
        } catch (java.io.IOException e) {
          throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
    }
    var payload =
        Map.of(
            "method",
            req.getMethod(),
            "path",
            path,
            "query",
            params,
            "body",
            body,
            "uploads",
            uploads,
            "user",
            Map.of("userId", actor.id(), "role", actor.role(), "email", actor.email()));
    boolean cache =
        req.getMethod().equals("GET")
            && (path.equals("/api/placement/jobs/final-year")
                || (Set.of("admin", "super_admin").contains(actor.role())
                    && path.equals("/api/placement/jobs/meta")));
    var result = cache ? reference.getIfPresent(path) : null;
    if (result == null) {
      result = rules.run(payload, files);
      if (cache && result.path("status").asInt() == 200) reference.put(path, result);
    }
    int status = result.get("status").asInt();
    var response = ResponseEntity.status(status);
    result
        .path("headers")
        .fields()
        .forEachRemaining(e -> response.header(e.getKey(), e.getValue().asText()));
    if (status < 400) trail.release(req, status, result.get("body"));
    if (result.has("file"))
      return response.body(
          new FileSystemResource(JvmPorts.path(rules.root, result.get("file").asText())));
    if (result.has("binary")) return response.body(result.get("binary").binaryValue());
    return response.body(result.get("body"));
  }
}
