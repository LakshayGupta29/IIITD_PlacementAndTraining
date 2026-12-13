import StudentDirectory from "../components/StudentDirectory";
import BulkStudentImport from "../components/BulkStudentImport";
import StudentRegistration from "../components/StudentRegistration";
import StudentRoleManagement from "../components/StudentRoleManagement";

// Admin "People" screens. Each is a page of the shared app shell (the old admin sidebar is gone).
const wrap = (title, _subtitle, Body) => function Screen() {
  return (
    <section>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600, letterSpacing: "-0.01em" }}>{title}</h1>
      </div>
      <Body />
    </section>
  );
};

export const DirectoryPage = wrap("Student directory", "Search, edit eligibility, ban or unban students.", StudentDirectory);
export const ImportPage = wrap("Bulk import", "Add or update many students from a spreadsheet.", BulkStudentImport);
export const RegisterPage = wrap("Register student", "Create a single student account.", StudentRegistration);
export const RolesPage = wrap("Roles", "Give students PlaceCom or SCP access.", StudentRoleManagement);
