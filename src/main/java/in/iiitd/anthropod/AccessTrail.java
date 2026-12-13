package in.iiitd.anthropod;

import com.fasterxml.jackson.databind.*;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.*;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20)
class AccessTrail extends OncePerRequestFilter {
  private final JdbcTemplate db;
  private final ObjectMapper json;

  AccessTrail(JdbcTemplate db, ObjectMapper json) {
    this.db = db;
    this.json = json;
  }

  @Override
  protected boolean shouldNotFilter(HttpServletRequest r) {
    return !r.getRequestURI().startsWith("/api/") || r.getRequestURI().equals("/api/health");
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest r, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    UUID id = UUID.randomUUID();
    r.setAttribute("requestId", id);
    response.setHeader("X-Request-Id", id.toString());
    response.setHeader("Cache-Control", "private, no-store");
    save(r, 0, "request", null);
    boolean finished = false;
    try {
      chain.doFilter(r, response);
      finished = true;
    } finally {
      save(r, finished ? response.getStatus() : 500, finished ? "completed" : "interrupted", null);
    }
  }

  // Retain only the returned identifiers, never raw filters, credentials, file contents or body
  // text.
  private void ids(JsonNode node, Set<String> out) {
    if (node == null) return;
    if (node.isObject())
      node.fields()
          .forEachRemaining(
              entry -> {
                String key = entry.getKey();
                var v = entry.getValue();
                if ((key.equals("id") || key.endsWith("Id") || key.endsWith("_id"))
                    && v.asText().matches("[a-fA-F0-9-]{1,40}")) out.add(key + "=" + v.asText());
                if (v.isContainerNode()) ids(v, out);
              });
    if (node.isArray()) node.forEach(v -> ids(v, out));
  }

  void release(HttpServletRequest r, int status, JsonNode body) throws IOException {
    var references = new LinkedHashSet<String>();
    ids(body, references);
    save(r, status, "release", json.writeValueAsString(references));
  }

  private void save(HttpServletRequest r, int status, String event, String manifest) {
    var actor = (Accounts.Account) r.getAttribute("actor");
    String path = r.getRequestURI().replaceAll("[^A-Za-z0-9/_-]", "_");
    db.update(
        "insert into"
            + " anthropod_auth.access_events(request_id,actor_id,role,method,resource,status,event,manifest)"
            + " values(?,?,?,?,?,?,?,?::jsonb)",
        r.getAttribute("requestId"),
        actor == null ? null : actor.id(),
        actor == null ? null : actor.role(),
        r.getMethod(),
        path.substring(0, Math.min(path.length(), 300)),
        status,
        event,
        manifest);
  }
}
