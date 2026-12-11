import { useState } from 'react';

export default function useAdminEditor({ handleUpdateEmployee, handleUpdateAdmin, setMessage }) {
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const startEditingEmployee = (employee) => {
    setEditingEmployee(employee);
    setEditForm({
      name: employee.name || '',
      position: employee.position || '',
      username: employee.username || '',
      password: '',
      age: employee.age || '',
      employeeCode: employee.employeeCode || '',
      leaveEntitlements: employee.leaveEntitlements || { paid: 12, unpaid: 0, birthday: 1, paternity: 15 }
    });
  };

  const startEditingAdmin = (admin) => {
    setEditingAdmin(admin);
    setEditForm({ name: admin.name || '', position: admin.position || '', username: admin.username || '', password: '', age: admin.age || '', locationId: admin.locationId || '' });
  };

  const saveEmployee = async (event) => {
    event.preventDefault();
    try {
      await handleUpdateEmployee(editingEmployee.id, editForm);
      setMessage('Employee profile updated successfully.');
      setEditingEmployee(null);
      setEditForm(null);
    } catch (error) {
      setMessage(error.message || 'Unable to update employee.');
    }
  };

  const saveAdmin = async (event) => {
    event.preventDefault();
    try {
      await handleUpdateAdmin(editingAdmin.id, editForm);
      setMessage('Admin profile updated successfully.');
      setEditingAdmin(null);
      setEditForm(null);
    } catch (error) {
      setMessage(error.message || 'Unable to update admin.');
    }
  };

  return {
    editingEmployee, setEditingEmployee, editingAdmin, setEditingAdmin, editForm,
    setEditForm, startEditingEmployee, startEditingAdmin, saveEmployee, saveAdmin
  };
}