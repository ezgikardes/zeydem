# 004 · The backend is split into layers that call one way

**Status:** Accepted

**Context:** The backend starts with ZEY-12. A Spring Boot app lets any class call any other:
a controller can read the database itself, and an entity can be returned straight as JSON.
Both work on the first day and leak later: column names reach the frontend, and the business
rules end up scattered across controllers. The course's week 5 asks for layer boundaries that a
test enforces.

**Options:**
- **Package by layer:** `controller`, `service`, `repository`, `domain`, each holding that kind of
  class for every feature.
- **Package by feature:** `product`, `order`, each holding its own controller, service and
  repository.
- **No rule:** keep classes where they fall and rely on review.

**Decision:** Package by layer, under `com.zeydem`:

```mermaid
flowchart TD
    controller["controller<br/>HTTP in and out,<br/>errors as ProblemDetail"]
    service["service<br/>the rules; turns entities into DTOs"]
    repository["repository<br/>Spring Data interfaces"]
    domain["domain<br/>JPA entities"]
    dto["dto<br/>the shape of each answer"]
    payment["payment<br/>what is behind PaymentGateway"]

    controller --> service
    controller --> dto
    service --> dto
    service --> repository
    service --> domain
    repository --> domain
    payment --> service
```

- A controller calls only services. It never sees a repository or an entity.
- A service returns DTOs, so an entity never leaves the service and repository layers.
- The DTOs (`ProductResponse`…) live in their own `dto` package, next to the others: both the
  controller and the service use them, so they belong to neither. A DTO depends on nothing in
  the other layers; it is the shape of the HTTP answer, written as a record.
- The one handler that turns every error into a `ProblemDetail` lives in `controller`.
- **The payment seam (ZEY-25):** `PaymentGateway`, the interface the order needs, lives in
  `service`, because the side that uses it owns it. What is behind it (the fake that always pays,
  iyzico in ZEY-41) lives in `payment`, which may reach into `service` to implement it. Nothing
  reaches into `payment`, so `OrderService` cannot know which provider takes the money.
- An ArchUnit test checks the arrows. A class that breaks one turns the build red and is named
  in the failure.

**Why this option:**
- The MVP has few features (products, orders, login); five packages stay small and each layer
  can be read in one place.
- Layers by package give ArchUnit a simple rule to check: "classes in `..controller..` do not
  depend on `..repository..` or `..domain..`".
- A rule in a test does not depend on anyone remembering it.

**Evidence:** `docs/architecture.md`, "Boundaries": controllers return DTOs, layers go one way,
ArchUnit fails the build on a controller that calls a repository.

**Trade-off accepted:**
- One feature is spread over five packages; a change to products touches several folders.
- A service maps every entity to a DTO, even when the two look the same today.
- Package by layer gets crowded as features grow.

**Revisit when:** a package holds so many classes that finding one feature's code is slow,
usually around the point a second large feature (orders, ZEY-25) is in. Package by feature,
with the same layers inside each, is the next step.
