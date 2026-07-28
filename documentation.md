# E-Commerce Backend: Design and Implementation

This document outlines the core architecture and implementation decisions for the e-commerce backend service.

---

## 1. System Architecture

The application implements a strict layered architecture pattern to enforce separation of concerns:

*   **Models:** JPA Entities mapping directly to database tables (`User`, `Product`, `Order`, `OrderItem`, `Role`).
*   **Repositories:** Spring Data JPA interfaces for database interaction.
*   **Services:** Encapsulate all business logic and transaction boundaries.
*   **Controllers:** Expose REST API endpoints and manage HTTP request/response lifecycles.
*   **DTOs (Data Transfer Objects):** Define API contracts for requests and responses.

**Database Configuration:** MySQL is utilized as the primary relational data store due to its standard compatibility with Spring Data JPA and suitability for e-commerce transactional workloads.

---

## 2. Implementation Decisions

### A. Data Transfer Objects (DTOs)
*   **Implementation:** API boundaries strictly consume and return DTOs (e.g., `OrderRequest`, `UserResponse`).
*   **Rationale:** Prevents exposure of internal entity structures and sensitive data (e.g., password hashes). Enables API-level validation (using `jakarta.validation`) independent of database constraints.

### B. Authentication and Authorization
*   **Implementation:** Stateless JSON Web Tokens (JWT) combined with Spring Security and Role-Based Access Control (RBAC).
*   **Rationale:** Stateless architecture eliminates the need for server-side session replication, enabling horizontal scalability. RBAC ensures strict endpoint protection (e.g., `POST /api/products` is restricted to the `ADMIN` role).

### C. Transaction Management
*   **Implementation:** The `@Transactional` annotation is applied at the service layer, particularly on `OrderService.placeOrder()`.
*   **Rationale:** Order placement involves multiple discrete database operations (order creation, item assignment, stock deduction). Transactional boundaries ensure atomicity, preventing data inconsistencies (e.g., stock depletion without order creation) in the event of an application exception.

### D. Historical Pricing Integrity
*   **Implementation:** The `OrderItem` entity maintains a `priceAtPurchase` field.
*   **Rationale:** Decouples historical order data from current product pricing. Ensures that future modifications to a `Product`'s price do not retroactively alter the calculated totals of finalized orders.

### E. Global Exception Handling
*   **Implementation:** A centralized `@RestControllerAdvice` component intercepts application exceptions.
*   **Rationale:** Normalizes all error responses into a consistent JSON structure. Prevents the exposure of raw Java stack traces to the client layer, mitigating potential information disclosure vulnerabilities.

### F. Application Bootstrapping
*   **Implementation:** A `DataSeeder` component implementing `CommandLineRunner` injects a default `admin` user on application startup.
*   **Rationale:** Automates the creation of the initial high-privileged account without exposing insecure admin-creation endpoints on the public API.

### G. Automated Unit Testing
*   **Implementation:** Core business logic and API endpoints (Services, Security utilities, and REST Controllers) are verified via JUnit 5, Mockito, and Spring `MockMvc`.
*   **Rationale:** Unit tests isolate the service layer from external dependencies via mocking, enabling fast execution for business logic. Controller tests utilizing `@WebMvcTest` and `MockMvc` validate routing, HTTP status codes, DTO validation, and security constraints (RBAC) without bootstrapping the full application context.

### H. API Documentation
*   **Implementation:** OpenAPI 3.0 specification generated dynamically via `springdoc-openapi-starter-webmvc-ui`.
*   **Rationale:** Provides an interactive, self-updating Swagger UI. This eliminates the operational overhead of maintaining static API documentation and offers consumers a reliable contract for integration.

### I. Database Schema & Data Types
*   **Implementation:** Enums like `OrderStatus` are mapped as `VARCHAR` rather than strict database `ENUM` types.
*   **Rationale:** Prevents rigid schema constraints (e.g., `Data truncated for column`) when enum values evolve in the Java codebase, allowing safe, code-driven state management (like defaulting orders to `COMPLETED`).

### J. Foreign Key & Deletion Policies
*   **Implementation:** The `Product` entity uses `cascade = CascadeType.REMOVE` on its `orderItems` collection.
*   **Rationale:** Allows administrators to seamlessly delete products from the catalog. Cascading the deletion automatically cleans up orphaned `order_item` records to prevent foreign key constraint violations during deletion.

### K. Exception Handling Enhancements
*   **Implementation:** `DataIntegrityViolationException` is explicitly caught in the `GlobalExceptionHandler` to return a `409 Conflict`.
*   **Rationale:** Prevents generic 500 internal server errors when database constraints are violated. The frontend intercepts this to display precise error messages instead of falling back to generic permission warnings.

---

## 3. Frontend Architecture

The application's frontend is built with Angular 18, employing standalone components and reactive programming principles.

### A. Routing & Navigation
*   **Implementation:** The application utilizes standard Angular routing (`app.routes.ts`) to manage single-page application (SPA) navigation. 
*   **Rationale:** Initial routes include `/login` and `/register`, with a default redirect to the login page. This enables seamless transitions between views without full-page reloads.

### B. State and Forms
*   **Implementation:** Authentication forms use Angular's `ReactiveFormsModule`.
*   **Rationale:** Reactive forms provide a model-driven approach to handling form inputs whose values change over time. This enables robust client-side validation (e.g., required fields, minimum lengths, valid email formats) before submitting data to the server.

### C. Services & API Communication
*   **Implementation:** An injected `AuthService` handles HTTP communication via Angular's `HttpClient`.
*   **Rationale:** Encapsulating HTTP logic into a centralized service adheres to the single responsibility principle, making the UI components lightweight and focused solely on presentation.

### D. Styling & Theming
*   **Implementation:** Global styling is managed in `styles.css` using native CSS variables (Custom Properties) and a sleek, dark-themed "glassmorphism" aesthetic with the "Inter" font.
*   **Rationale:** Keeping styling vanilla and utilizing CSS variables allows for a modern, premium feel without the overhead of heavy CSS frameworks. Glassmorphism creates depth and a highly engaging UI.

### E. E-Commerce Flow and Components
*   **Implementation:** The application implements standard e-commerce routes (`/products`, `/cart`, `/checkout`, `/profile`, `/admin`).
*   **Rationale:** Provides a complete end-to-end shopping experience. The `CartService` manages local shopping cart state utilizing an RxJS `BehaviorSubject` to broadcast cart updates across components.
*   **Security:** Protected routes (`/checkout`, `/profile`, `/admin`) manually attach the `auth_token` stored in `localStorage` to authorization headers via dedicated HTTP services (`OrderService`, `ProductService`), enforcing the backend RBAC constraints at the HTTP layer.

### F. Client-Side Stock Validation
*   **Implementation:** `CartService.addToCart()` and `updateQuantity()` validate requested quantity against `product.stockQuantity` before updating cart state. Both methods return a result object (`{ success, message }`) consumed by components.
*   **Rationale:** Prevents the cart from silently exceeding available stock before a request ever reaches the backend, reducing failed checkout attempts.

### G. Toast Notifications
*   **Implementation:** A `ToastService` broadcasts messages consumed by a global `ToastComponent`. All cart mutations, checkout results, and admin actions trigger contextual success or error toasts.
*   **Rationale:** Provides immediate, non-blocking feedback on user actions without navigating away from the current view.

### H. Admin Product Management
*   **Implementation:** The `/admin` route includes an inline "Add Product" form and per-row "Delete" actions. Delete errors surface the exact backend message (e.g., foreign key conflicts) rather than a generic permissions warning.
*   **Rationale:** Admin can manage the full product catalog. Error propagation from the backend (`err.error.message`) gives actionable context directly in the UI.

### I. Checkout & Order Placement
*   **Implementation:** `CheckoutComponent` constructs an `OrderRequest` payload from `CartService` state and posts it to `/api/orders` with the JWT `Authorization` header. On success, the cart is cleared.
*   **Bug fixed:** Orders defaulted to `COMPLETED` status both in the `OrderService` builder and the `Order` entity `@Builder.Default`, replacing the previous `PENDING` default that caused a `Data truncated` SQL error due to a mismatched database `ENUM` constraint.

### J. Smooth Anchor Scrolling
*   **Implementation:** The "SHOP NOW" hero button on the products page calls `scrollToProducts()` which uses `scrollIntoView({ behavior: 'smooth' })` to scroll to `#products-section`.
*   **Rationale:** Angular's router intercepts bare hash links; a programmatic scroll ensures reliable cross-browser behaviour within the SPA.
