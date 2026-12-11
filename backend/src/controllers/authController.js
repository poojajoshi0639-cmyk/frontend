const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/database');
const { getUsers } = require('../services/userRepository');

async function loginUser(req, res) {
  try {
    const { username, password, role } = req.body;
    const users = await getUsers(null, null, false);
    const user = users.find(
      (entry) => entry.username === username
        && entry.password === password
        && (!role || (role === 'admin' ? ['admin', 'superadmin'].includes(entry.role) : entry.role === role))
    );

    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, locationId: user.locationId, locationName: user.locationName },
      jwtSecret
    );

    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        position: user.position,
        age: user.age,
        employeeCode: user.employeeCode,
        role: user.role,
        locationId: user.locationId,
        locationName: user.locationName,
        shiftId: user.shiftId,
        shiftName: user.shiftName,
        shiftStartTime: user.shiftStartTime,
        shiftEndTime: user.shiftEndTime,
        adminId: user.adminId,
        adminName: user.adminName,
        leaveEntitlements: user.leaveEntitlements
      }
    });
  } catch (error) {
    return res.status(503).json({ message: error.message || 'Database is unavailable.' });
  }
}

module.exports = { loginUser };
