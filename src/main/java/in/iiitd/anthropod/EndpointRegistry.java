package in.iiitd.anthropod;

import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/**
 * Publish the imported handlers as concrete Spring MVC mappings. Fail startup on contract drift.
 */
@Component
class EndpointRegistry implements SmartInitializingSingleton {
  private final Rules rules;
  private final Api api;
  private final RequestMappingHandlerMapping mappings;

  EndpointRegistry(
      Rules rules,
      Api api,
      @Qualifier("requestMappingHandlerMapping") RequestMappingHandlerMapping mappings) {
    this.rules = rules;
    this.api = api;
    this.mappings = mappings;
  }

  public void afterSingletonsInstantiated() {
    try {
      var method = Api.class.getDeclaredMethod("handle", HttpServletRequest.class, Jwt.class);
      for (var entry : rules.routes) {
        String[] parts = entry.split(" ");
        String path = parts[1].replaceAll(":([a-zA-Z][a-zA-Z0-9_]*)", "{$1}");
        mappings.registerMapping(
            RequestMappingInfo.paths(path, path + "/")
                .methods(RequestMethod.valueOf(parts[0]))
                .options(mappings.getBuilderConfiguration())
                .build(),
            api,
            method);
      }
      var inventory = new TreeSet<String>();
      for (var mapping : mappings.getHandlerMethods().keySet())
        for (var pattern : mapping.getPatternValues())
          if (pattern.startsWith("/api/") && !pattern.endsWith("/"))
            for (var verb : mapping.getMethodsCondition().getMethods())
              inventory.add(verb + " " + pattern.replaceAll("\\{(\\w+)\\}", ":$1"));
      var expected =
          new TreeSet<>(
              new ClassPathResource("routes.txt")
                  .getContentAsString(StandardCharsets.UTF_8)
                  .lines()
                  .toList());
      if (!expected.equals(inventory)) {
        var extra = new TreeSet<>(inventory);
        extra.removeAll(expected);
        expected.removeAll(inventory);
        throw new IllegalStateException("Routes missing " + expected + " extra " + extra);
      }
    } catch (ReflectiveOperationException | java.io.IOException e) {
      throw new IllegalStateException(e);
    }
  }
}
