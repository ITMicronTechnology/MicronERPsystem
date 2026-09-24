package com.micron.backend.service;

import com.micron.backend.dto.UserRequest;
import com.micron.backend.dto.UserView;
import com.micron.backend.entity.*;
import com.micron.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

/** Phase 1 System Admin: departments, roles, users, client contacts. */
@Service
@RequiredArgsConstructor
public class SystemAdminService {

    private final DepartmentRepository departmentRepo;
    private final RoleRepository roleRepo;
    private final UserRepository userRepo;
    private final EmployeeRepository employeeRepo;
    private final ClientRepository clientRepo;
    private final ClientContactRepository contactRepo;
    private final PasswordEncoder encoder;

    /* ==================== Departments ==================== */

    public List<Department> allDepartments() { return departmentRepo.findAll(Sort.by("departmentName")); }

    public Department createDepartment(Department d) {
        d.setId(null);
        departmentRepo.findByDepartmentNameIgnoreCase(d.getDepartmentName())
                .ifPresent(x -> { throw new IllegalArgumentException("Department already exists: " + d.getDepartmentName()); });
        return departmentRepo.save(d);
    }

    public Department updateDepartment(Long id, Department d) {
        Department cur = departmentRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Department not found: " + id));
        cur.setDepartmentName(d.getDepartmentName());
        cur.setDescription(d.getDescription());
        return departmentRepo.save(cur);
    }

    public void deleteDepartment(Long id) {
        try { departmentRepo.deleteById(id); departmentRepo.flush(); }
        catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException("Department has employees linked - reassign them first.");
        }
    }

    /* ==================== Roles ==================== */

    public List<Role> allRoles() { return roleRepo.findAll(Sort.by("roleName")); }

    public Role createRole(Role r) {
        r.setId(null);
        roleRepo.findByRoleNameIgnoreCase(r.getRoleName())
                .ifPresent(x -> { throw new IllegalArgumentException("Role already exists: " + r.getRoleName()); });
        if (r.getStatus() == null || r.getStatus().isBlank()) r.setStatus("Active");
        return roleRepo.save(r);
    }

    public Role updateRole(Long id, Role r) {
        Role cur = roleRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Role not found: " + id));
        cur.setRoleName(r.getRoleName());
        cur.setDescription(r.getDescription());
        if (r.getStatus() != null && !r.getStatus().isBlank()) cur.setStatus(r.getStatus());
        return roleRepo.save(cur);
    }

    public void deleteRole(Long id) {
        try { roleRepo.deleteById(id); roleRepo.flush(); }
        catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException("Role is assigned to users - reassign them first.");
        }
    }

    /* ==================== Users ==================== */

    public List<UserView> allUsers() {
        return userRepo.findAll(Sort.by("username")).stream()
                .map(u -> new UserView(
                        u.getId(), u.getUsername(),
                        u.getRole() != null ? u.getRole().getRoleName() : null,
                        u.getEmployee() != null ? u.getEmployee().getId() : null,
                        u.getEmployee() != null ? u.getEmployee().getFullName() : null))
                .toList();
    }

    public UserView createUser(UserRequest r) {
        if (r.username() == null || r.username().isBlank())
            throw new IllegalArgumentException("Username is required");
        if (r.password() == null || r.password().isBlank())
            throw new IllegalArgumentException("Password is required");
        if (userRepo.existsByUsername(r.username().trim()))
            throw new IllegalArgumentException("Username already taken: " + r.username());

        User u = User.builder()
                .username(r.username().trim())
                .password(encoder.encode(r.password()))
                .role(resolveRole(r.roleName()))
                .employee(resolveEmployee(r.employeeId()))
                .build();
        return toView(userRepo.save(u));
    }

    public UserView updateUser(Long id, UserRequest r) {
        User u = userRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        if (r.username() != null && !r.username().isBlank()) {
            String uname = r.username().trim();
            if (!uname.equals(u.getUsername()) && userRepo.existsByUsername(uname))
                throw new IllegalArgumentException("Username already taken: " + uname);
            u.setUsername(uname);
        }
        if (r.password() != null && !r.password().isBlank())
            u.setPassword(encoder.encode(r.password()));
        if (r.roleName() != null) u.setRole(resolveRole(r.roleName()));
        if (r.employeeId() != null) u.setEmployee(resolveEmployee(r.employeeId()));
        return toView(userRepo.save(u));
    }

    public void deleteUser(Long id) {
        User u = userRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        if ("admin".equals(u.getUsername()))
            throw new IllegalArgumentException("The default 'admin' account cannot be deleted.");
        userRepo.delete(u);
    }

    private Role resolveRole(String roleName) {
        if (roleName == null || roleName.isBlank()) return null;
        return roleRepo.findByRoleNameIgnoreCase(roleName.trim())
                .orElseThrow(() -> new IllegalArgumentException("Role not found: " + roleName));
    }

    private Employee resolveEmployee(Long employeeId) {
        if (employeeId == null) return null;
        return employeeRepo.findById(employeeId)
                .orElseThrow(() -> new IllegalArgumentException("Employee not found: " + employeeId));
    }

    private UserView toView(User u) {
        return new UserView(u.getId(), u.getUsername(),
                u.getRole() != null ? u.getRole().getRoleName() : null,
                u.getEmployee() != null ? u.getEmployee().getId() : null,
                u.getEmployee() != null ? u.getEmployee().getFullName() : null);
    }

    /* ==================== Client contacts ==================== */

    public List<ClientContact> contactsOf(Long clientId) { return contactRepo.findByClientId(clientId); }

    public ClientContact addContact(Long clientId, ClientContact c) {
        Client client = clientRepo.findById(clientId)
                .orElseThrow(() -> new IllegalArgumentException("Client not found: " + clientId));
        c.setId(null);
        c.setClient(client);
        return contactRepo.save(c);
    }

    public ClientContact updateContact(Long contactId, ClientContact c) {
        ClientContact cur = contactRepo.findById(contactId)
                .orElseThrow(() -> new IllegalArgumentException("Contact not found: " + contactId));
        cur.setContactName(c.getContactName());
        cur.setDesignation(c.getDesignation());
        cur.setMobile(c.getMobile());
        cur.setEmail(c.getEmail());
        return contactRepo.save(cur);
    }

    public void deleteContact(Long contactId) { contactRepo.deleteById(contactId); }
}
