package in.iiitd.anthropod;

import java.util.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

@SpringBootApplication
@EnableScheduling
public class Anthropod {
  public static void main(String[] args) {
    TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
    SpringApplication.run(Anthropod.class, args);
  }

  @Bean
  BCryptPasswordEncoder encoder() {
    return new BCryptPasswordEncoder(12);
  }

  @Bean
  ApplicationRunner bootstrap(JdbcTemplate db, BCryptPasswordEncoder encoder) {
    return args -> {
      String email = System.getenv("INITIAL_ADMIN_EMAIL"),
          pw = System.getenv("INITIAL_ADMIN_PASSWORD");
      if ((email == null || email.isBlank()) && (pw == null || pw.isBlank())) return;
      if (email == null
          || !email.contains("@")
          || pw == null
          || pw.length() < 16
          || pw.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
        throw new IllegalArgumentException(
            "Configure both bootstrap values and a strong password (16 characters to 72 bytes)");
      db.update(
          "insert into users(email,password_hash,activated_at,role) select"
              + " lower(?),?,now(),'super_admin' where not exists(select from users) on conflict do"
              + " nothing",
          email,
          encoder.encode(pw));
    };
  }
}
