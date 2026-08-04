package com.micron.backend.controller;

import com.micron.backend.dto.UserRequest;
import com.micron.backend.dto.UserView;
import com.micron.backend.entity.ClientContact;
import com.micron.backend.entity.Department;
import com.micron.backend.entity.Role;
import com.micron.backend.service.SystemAdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Phase 1 System Admin API.
 * Protected by SecurityConfig: /api/sysadmin/** requires ROLE_SYSTEM_ADMIN.
 */
@RestController
@RequestMapping("/api/sysadmin")
@RequiredArgsConstructor
public class SystemAdminController {

    private final SystemAdminService service;

    /* ---------- Departments ---------- */
    @GetMapping("/departments")
    public List<Department> departments() { return service.allDepartments(); }
    @PostMapping("/departments")
    public Department createDepartment(@RequestBody Department d) { return service.createDepartment(d); }
    @PutMapping("/departments/{id}")
    public Department updateDepartment(@PathVariable Long id, @RequestBody Department d) { return service.updateDepartment(id, d); }
    @DeleteMapping("/departments/{id}")
    public void deleteDepartment(@PathVariable Long id) { service.deleteDepartment(id); }

    /* ---------- Roles ---------- */
    @GetMapping("/roles")
    public List<Role> roles() { return service.allRoles(); }
    @PostMapping("/roles")
    public Role createRole(@RequestBody Role r) { return service.createRole(r); }
    @PutMapping("/roles/{id}")
    public Role updateRole(@PathVariable Long id, @RequestBody Role r) { return service.updateRole(id, r); }
    @DeleteMapping("/roles/{id}")
    public void deleteRole(@PathVariable Long id) { service.deleteRole(id); }

    /* ---------- Users ---------- */
    @GetMapping("/users")
    public List<UserView> users() { return service.allUsers(); }
    @PostMapping("/users")
    public UserView createUser(@RequestBody UserRequest r) { return service.createUser(r); }
    @PutMapping("/users/{id}")
    public UserView updateUser(@PathVariable Long id, @RequestBody UserRequest r) { return service.updateUser(id, r); }
    @DeleteMapping("/users/{id}")
    public void deleteUser(@PathVariable Long id) { service.deleteUser(id); }

    /* ---------- Client contacts ---------- */
    @GetMapping("/clients/{clientId}/contacts")
    public List<ClientContact> contacts(@PathVariable Long clientId) { return service.contactsOf(clientId); }
    @PostMapping("/clients/{clientId}/contacts")
    public ClientContact addContact(@PathVariable Long clientId, @RequestBody ClientContact c) { return service.addContact(clientId, c); }
    @PutMapping("/contacts/{contactId}")
    public ClientContact updateContact(@PathVariable Long contactId, @RequestBody ClientContact c) { return service.updateContact(contactId, c); }
    @DeleteMapping("/contacts/{contactId}")
    public void deleteContact(@PathVariable Long contactId) { service.deleteContact(contactId); }
}
