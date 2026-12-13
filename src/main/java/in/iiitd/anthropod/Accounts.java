package in.iiitd.anthropod;

import com.github.benmanes.caffeine.cache.*;
import jakarta.servlet.http.HttpServletRequest;
import java.time.*;
import java.util.*;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
class Accounts {
  private final JdbcTemplate db;
  private final JwtEncoder encoder;
  private final BCryptPasswordEncoder passwords;
  private final String dummy;
  private final Cache<String, Integer> attempts =
      Caffeine.newBuilder().maximumSize(20000).expireAfterWrite(Duration.ofMinutes(2)).build();

  Accounts(JdbcTemplate db, JwtEncoder encoder, BCryptPasswordEncoder passwords) {
    this.db = db;
    this.encoder = encoder;
    this.passwords = passwords;
    dummy = passwords.encode(UUID.randomUUID().toString());
  }

  @GetMapping("/api/health")
  Map<?, ?> health() {
    return Map.of("success", true, "message", "Training & Placement @ IIITD API is running");
  }

  record Account(long id, String email, String role, boolean activated, int version) {
    Map<String, Object> view() {
      return Map.of(
          "id",
          id,
          "email",
          email,
          "role",
          role,
          "activated",
          activated,
          "mustChangePassword",
          pending());
    }

    boolean pending() {
      return role.equals("student") && !activated;
    }
  }

  Account current(Jwt jwt, HttpServletRequest req) {
    if (jwt == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    var list =
        db.query(
            "select id,email,role,activated_at,token_version from users where id=? and"
                + " (token_version=? or (token_version=?+1 and activation_session=?::uuid))",
            (rs, i) ->
                new Account(
                    rs.getLong(1),
                    rs.getString(2),
                    rs.getString(3),
                    rs.getTimestamp(4) != null,
                    rs.getInt(5)),
            Long.parseLong(jwt.getSubject()),
            ((Number) jwt.getClaim("ver")).intValue(),
            ((Number) jwt.getClaim("ver")).intValue(),
            jwt.getId());
    if (list.isEmpty()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    req.setAttribute("actor", list.getFirst());
    return list.getFirst();
  }

  record Credentials(String email, String password) {}

  private ResponseEntity<?> fail(int code, String reason) {
    return ResponseEntity.status(code).body(Map.of("success", false, "message", reason));
  }

  @PostMapping("/api/auth/login")
  ResponseEntity<?> login(@RequestBody Credentials in, HttpServletRequest req) {
    if (in.email() == null
        || in.password() == null
        || in.email().isBlank()
        || in.password().isEmpty()) return fail(400, "Email and password are required");
    var key = in.email().trim().toLowerCase(Locale.ROOT);
    if (key.length() > 255
        || in.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
      return fail(401, "Invalid credentials");
    if (attempts.asMap().merge(key, 1, Integer::sum) > 10) return fail(429, "Try again later");
    var rows = db.queryForList("select * from users where lower(email)=?", key);
    var row = rows.isEmpty() ? Map.<String, Object>of() : rows.getFirst();
    String hash = (String) row.get("password_hash");
    if (!passwords.matches(in.password(), hash == null ? dummy : hash) || hash == null)
      return fail(401, "Invalid credentials");
    attempts.invalidate(key);
    var u =
        new Account(
            ((Number) row.get("id")).longValue(),
            (String) row.get("email"),
            (String) row.get("role"),
            row.get("activated_at") != null,
            (int) row.get("token_version"));
    req.setAttribute("actor", u);
    var now = Instant.now();
    var claims =
        JwtClaimsSet.builder()
            .issuer("anthropod")
            .subject("" + u.id())
            .issuedAt(now)
            .expiresAt(now.plus(Duration.ofDays(1)))
            .id(UUID.randomUUID().toString())
            .claim("userId", u.id())
            .claim("role", u.role())
            .claim("ver", u.version())
            .build();
    var token =
        encoder
            .encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
            .getTokenValue();
    return ResponseEntity.ok(
        Map.of(
            "success",
            true,
            "message",
            "Login successful",
            "data",
            Map.of("token", token, "user", u.view())));
  }

  record Change(String newPassword, String confirmPassword) {}

  @PostMapping("/api/auth/change-password")
  ResponseEntity<?> change(
      @AuthenticationPrincipal Jwt jwt, @RequestBody Change in, HttpServletRequest req) {
    var u = current(jwt, req);
    String p = in.newPassword();
    if (!u.pending()) return fail(400, "Student activation required");
    if (p == null || !p.equals(in.confirmPassword())) return fail(400, "Passwords do not match");
    if (!p.matches("(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}")
        || p.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
      return fail(
          400, "Use at least 8 characters including uppercase, lowercase, number and symbol");
    if (db.update(
            "update users set password_hash=?,activated_at=now(), activation_session=?::uuid,"
                + " token_version=token_version+1 where id=? and activated_at is null and"
                + " role='student'",
            passwords.encode(p),
            jwt.getId(),
            u.id())
        != 1) return fail(409, "Account already activated");
    return ResponseEntity.ok(
        Map.of(
            "success",
            true,
            "message",
            "Password changed successfully",
            "data",
            Map.of(
                "user", new Account(u.id(), u.email(), u.role(), true, u.version() + 1).view())));
  }
}
