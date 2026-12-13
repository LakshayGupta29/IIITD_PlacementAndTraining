package in.iiitd.anthropod;

import com.fasterxml.jackson.databind.*;
import jakarta.annotation.PreDestroy;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import javax.sql.DataSource;
import org.graalvm.polyglot.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
class Rules {
  private final Engine engine =
      Engine.newBuilder().option("engine.WarnInterpreterOnly", "false").build();
  private final BlockingQueue<Context> pool;
  private final ObjectMapper json;
  private final DataSource db;
  private final BCryptPasswordEncoder encoder;
  private final JavaMailSender mail;
  final Path root;
  final Set<String> routes = new TreeSet<>();
  final boolean mailEnabled;

  Rules(
      ObjectMapper json,
      DataSource db,
      BCryptPasswordEncoder encoder,
      JavaMailSender mail,
      @Value("${STORAGE_DIR:./storage}") String dir,
      @Value("${RULE_WORKERS:4}") int workers)
      throws Exception {
    this.json = json;
    this.db = db;
    this.encoder = encoder;
    this.mail = mail;
    root = Path.of(dir).toAbsolutePath().normalize();
    for (var child : List.of("resumes", "job-attachments"))
      Files.createDirectories(root.resolve(child));
    mailEnabled =
        List.of("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "MAIL_FROM").stream()
            .allMatch(k -> !System.getenv().getOrDefault(k, "").isBlank());
    Map<String, String> env = new HashMap<>();
    env.put("STORAGE_DIR", "storage");
    for (var k : List.of("CLIENT_URL", "PLACEMENT_FINAL_YEAR"))
      if (System.getenv(k) != null) env.put(k, System.getenv(k));
    if (mailEnabled)
      for (var k : List.of("SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "MAIL_FROM"))
        env.put(k, "configured");
    var source =
        Source.newBuilder(
                "js",
                new ClassPathResource("domain.js").getContentAsString(StandardCharsets.UTF_8),
                "domain.js")
            .build();
    pool = new ArrayBlockingQueue<>(workers);
    for (int i = 0; i < workers; i++) {
      var c =
          Context.newBuilder("js")
              .engine(engine)
              .allowHostAccess(HostAccess.EXPLICIT)
              .allowHostClassLookup(s -> false)
              .build();
      c.eval("js", "globalThis.process={env:" + json.writeValueAsString(env) + "}");
      c.eval(source);
      if (i == 0)
        routes.addAll(
            Arrays.asList(
                json.readValue(c.eval("js", "Placement.inventory()").asString(), String[].class)));
      pool.add(c);
    }
  }

  JsonNode run(Object request, List<MultipartFile> files) throws Exception {
    Context c = pool.poll(5, TimeUnit.SECONDS);
    if (c == null) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
    var bindings = c.getBindings("js");
    try (var host = new JvmPorts(db, json, root, files, encoder, mail)) {
      bindings.putMember("host", host);
      bindings.getMember("Placement").invokeMember("invoke", json.writeValueAsString(request));
      var value = bindings.getMember("result");
      if (value == null || value.isNull())
        throw new IllegalStateException("Unresolved asynchronous operation");
      return json.readTree(value.asString());
    } finally {
      bindings.removeMember("host");
      bindings.removeMember("result");
      pool.add(c);
    }
  }

  @Scheduled(fixedDelay = 30000, initialDelay = 10000)
  void closeRounds() throws Exception {
    task("close", 41101);
  }

  private void task(String name, int key) throws Exception {
    try (var c = db.getConnection();
        var stmt = c.prepareStatement("select pg_try_advisory_xact_lock(?)")) {
      c.setAutoCommit(false);
      stmt.setInt(1, key);
      try (var rs = stmt.executeQuery()) {
        rs.next();
        if (rs.getBoolean(1) && run(Map.of("task", name), List.of()).path("status").asInt() >= 400)
          throw new IllegalStateException(name);
      } finally {
        c.rollback();
      }
    }
  }

  @PreDestroy
  void stop() {
    engine.close(true);
  }
}
