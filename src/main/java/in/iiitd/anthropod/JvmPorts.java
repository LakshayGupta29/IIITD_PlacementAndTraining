package in.iiitd.anthropod;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.*;
import java.sql.*;
import java.util.*;
import java.util.zip.*;
import javax.crypto.*;
import javax.crypto.spec.SecretKeySpec;
import javax.sql.DataSource;
import org.graalvm.polyglot.HostAccess.Export;
import org.slf4j.*;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.multipart.MultipartFile;

/** One invocation. Only explicitly exported methods are visible to bundled domain modules. */
public final class JvmPorts implements AutoCloseable {
  private static final Logger log = LoggerFactory.getLogger(JvmPorts.class);
  private static final SecureRandom random = new SecureRandom();
  private static final Base64.Encoder b64 = Base64.getEncoder();
  private final DataSource db;
  private final ObjectMapper json;
  private final Path root;
  private final List<MultipartFile> files;
  private final BCryptPasswordEncoder encoder;
  private final JavaMailSender sender;
  private Connection tx;

  JvmPorts(
      DataSource db,
      ObjectMapper json,
      Path root,
      List<MultipartFile> files,
      BCryptPasswordEncoder encoder,
      JavaMailSender sender) {
    this.db = db;
    this.json = json;
    this.root = root;
    this.files = files;
    this.encoder = encoder;
    this.sender = sender;
  }

  @Export
  public void transaction(String cmd) throws SQLException {
    switch (cmd) {
      case "BEGIN" -> {
        if (tx != null) throw new IllegalStateException("Nested transaction");
        tx = db.getConnection();
        tx.setAutoCommit(false);
      }
      case "COMMIT" -> {
        tx.commit();
        tx.close();
        tx = null;
      }
      case "ROLLBACK" -> close();
      default -> throw new IllegalArgumentException();
    }
  }

  @Override
  public void close() throws SQLException {
    if (tx != null) {
      try {
        tx.rollback();
      } finally {
        tx.close();
        tx = null;
      }
    }
  }

  @Export
  public String sql(String sql, String params) throws Exception {
    try (Connection owned = tx == null ? db.getConnection() : null;
        PreparedStatement stmt = (tx == null ? owned : tx).prepareStatement(sql)) {
      Object[] args = json.readValue(params, Object[].class);
      for (int i = 0; i < args.length; i++) stmt.setObject(i + 1, args[i]);
      var rows = new ArrayList<Map<String, Object>>();
      boolean selected = stmt.execute();
      if (selected)
        try (var rs = stmt.getResultSet()) {
          var meta = rs.getMetaData();
          while (rs.next()) {
            var row = new LinkedHashMap<String, Object>();
            for (int i = 1; i <= meta.getColumnCount(); i++) {
              Object v = rs.getObject(i);
              if (v instanceof java.sql.Timestamp || v instanceof java.sql.Date)
                v = rs.getString(i);
              row.put(meta.getColumnLabel(i), v);
            }
            rows.add(row);
          }
        }
      return json.writeValueAsString(
          Map.of("rowCount", selected ? rows.size() : stmt.getUpdateCount(), "rows", rows));
    } catch (SQLException e) {
      log.warn(
          "Placement statement rejected, SQLSTATE {}, template {}",
          e.getSQLState(),
          sql.hashCode());
      return json.writeValueAsString(Map.of("error", Objects.toString(e.getSQLState(), "DB")));
    }
  }

  @Export
  public void failure(String stack) {
    log.warn("Domain exception {}", stack);
  }

  @Export
  public String uuid() {
    return UUID.randomUUID().toString();
  }

  @Export
  public String hash(String p) {
    return encoder.encode(p);
  }

  @Export
  public int randomInt(int bound) {
    return random.nextInt(bound);
  }

  @Export
  public String random(int size) {
    byte[] b = new byte[size];
    random.nextBytes(b);
    return b64.encodeToString(b);
  }

  @Export
  public String hmac(String key, String text) throws GeneralSecurityException {
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
    return HexFormat.of().formatHex(mac.doFinal(text.getBytes(StandardCharsets.UTF_8)));
  }

  @Export
  public boolean equal(String a, String b) {
    return MessageDigest.isEqual(
        a.getBytes(StandardCharsets.US_ASCII), b.getBytes(StandardCharsets.US_ASCII));
  }

  static Path path(Path root, String name) {
    if (!name.matches("storage/(resumes|job-attachments)/[a-zA-Z0-9_-]+(\\.pdf)?"))
      throw new IllegalArgumentException("Invalid document reference");
    var p = root.resolve(name.substring(8));
    if (Files.isSymbolicLink(p.getParent()) || Files.isSymbolicLink(p))
      throw new IllegalArgumentException("Invalid document location");
    return p;
  }

  @Export
  public String bytes(int index) throws IOException {
    return b64.encodeToString(files.get(index).getBytes());
  }

  @Export
  public void store(int index, String name) throws IOException {
    Path p = path(root, name);
    try (var in = files.get(index).getInputStream()) {
      Files.copy(in, p);
    }
  }

  @Export
  public boolean exists(String name) {
    return Files.isRegularFile(path(root, name));
  }

  @Export
  public void remove(String name) throws IOException {
    Files.deleteIfExists(path(root, name));
  }

  @Export
  public String prefix(String name) throws IOException {
    try (var in = Files.newInputStream(path(root, name))) {
      return b64.encodeToString(in.readNBytes(5));
    }
  }

  @Export
  public String inflate(String data, int limit) throws IOException {
    var inflater = new Inflater(true);
    try (var in =
        new InflaterInputStream(
            new ByteArrayInputStream(Base64.getDecoder().decode(data)), inflater)) {
      var bytes = in.readNBytes(limit + 1);
      if (bytes.length > limit) throw new IOException("Sheet too large");
      return b64.encodeToString(bytes);
    } finally {
      inflater.end();
    }
  }

  @Export
  public void mail(String to, String subject, String text, String attachments) throws Exception {
    var msg = sender.createMimeMessage();
    var helper = new MimeMessageHelper(msg, true, "UTF-8");
    helper.setFrom(System.getenv("MAIL_FROM"));
    helper.setTo(to.split(",\\s*"));
    helper.setSubject(subject);
    helper.setText(text);
    for (var f : json.readTree(attachments))
      helper.addAttachment(
          f.get("name").asText(), new ByteArrayResource(f.get("data").binaryValue()));
    sender.send(msg);
  }
}
