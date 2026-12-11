const mysql = require('mysql2/promise');
const config = require('./databaseConfig');
const initializeCoreSchema = require('./databaseCoreSchema');
const initializeOrganizationSchema = require('./databaseOrganizationSchema');

let pool = null;

async function initializeDatabase() {
  if (pool) {
    return pool;
  }

  try {
    const serverConnection = await mysql.createConnection({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password
    });

    await serverConnection.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.db.database.replace(/`/g, '``')}\``
    );
    await serverConnection.end();

    pool = mysql.createPool(config.db);
    await pool.query('SELECT 1');
    await initializeCoreSchema(pool, config.db.database);
    await initializeOrganizationSchema(pool);
    const [userColumns] = await pool.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users'`,
      [config.db.database]
    );
    const existingColumns = new Set(userColumns.map((column) => column.COLUMN_NAME));
    if (!existingColumns.has('age')) {
      await pool.query('ALTER TABLE users ADD COLUMN age INT NULL');
    }
    if (!existingColumns.has('employee_code')) {
      await pool.query('ALTER TABLE users ADD COLUMN employee_code VARCHAR(50) NULL UNIQUE');
    }
    if (!existingColumns.has('location_id')) {
      await pool.query('ALTER TABLE users ADD COLUMN location_id BIGINT NULL');
    }
    if (!existingColumns.has('is_active')) {
      await pool.query('ALTER TABLE users ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE');
    }
    if (!existingColumns.has('shift_id')) {
      await pool.query('ALTER TABLE users ADD COLUMN shift_id BIGINT NULL');
    }
    if (!existingColumns.has('manager_admin_id')) {
      await pool.query('ALTER TABLE users ADD COLUMN manager_admin_id BIGINT NULL');
    }
    await pool.query("ALTER TABLE users MODIFY role ENUM('superadmin', 'admin', 'employee') NOT NULL DEFAULT 'employee'");
    await pool.query("UPDATE users SET location_id = 1 WHERE location_id IS NULL");
    await pool.query(`
      CREATE TABLE IF NOT EXISTS attendance (
        id BIGINT PRIMARY KEY,
        user_id BIGINT NOT NULL,
        location_id BIGINT NULL,
        date DATE NOT NULL,
        check_in VARCHAR(20),
        check_out VARCHAR(20),
        working_hours VARCHAR(20),
        working_seconds INT NOT NULL DEFAULT 0,
        status ENUM('Present', 'Late') NOT NULL,
        status_override ENUM('Present', 'Late', 'Absent') NULL,
        raw_check_in DATETIME,
        raw_check_out DATETIME,
        shift_start_time TIME NULL,
        shift_end_time TIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT attendance_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS attendance_status_changes (
        id BIGINT PRIMARY KEY,
        user_id BIGINT NOT NULL,
        changed_by BIGINT NOT NULL,
        date DATE NOT NULL,
        status ENUM('Present', 'Late', 'Absent') NOT NULL,
        reason VARCHAR(1000) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX attendance_status_user_date (user_id, date),
        CONSTRAINT attendance_status_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT attendance_status_actor_fk FOREIGN KEY (changed_by) REFERENCES users(id)
      )
    `);
    await pool.query("ALTER TABLE attendance_status_changes MODIFY status ENUM('Present', 'Late', 'Absent') NOT NULL");
    await pool.query(`
      CREATE TABLE IF NOT EXISTS attendance_regularization_requests (
        id BIGINT PRIMARY KEY,
        requester_id BIGINT NOT NULL,
        reviewer_id BIGINT NOT NULL,
        requester_role ENUM('employee', 'admin') NOT NULL,
        shift_id BIGINT NULL,
        shift_label VARCHAR(50) NOT NULL,
        shift_start_time TIME NULL,
        shift_end_time TIME NULL,
        attendance_date DATE NOT NULL,
        requested_check_in TIME NOT NULL,
        requested_check_out TIME NOT NULL,
        reason VARCHAR(1000) NOT NULL,
        attachment_name VARCHAR(255) NULL,
        attachment_type VARCHAR(100) NULL,
        attachment_data LONGTEXT NULL,
        status ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
        reviewer_reason VARCHAR(1000) NULL,
        requester_notified BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        decided_at DATETIME NULL,
        INDEX regularization_reviewer_status (reviewer_id, status),
        INDEX regularization_requester_created (requester_id, created_at),
        CONSTRAINT regularization_requester_fk FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT regularization_reviewer_fk FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    const [regularizationColumns] = await pool.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'attendance_regularization_requests'`,
      [config.db.database]
    );
    const existingRegularizationColumns = new Set(regularizationColumns.map((column) => column.COLUMN_NAME));
    if (!existingRegularizationColumns.has('shift_id')) await pool.query('ALTER TABLE attendance_regularization_requests ADD COLUMN shift_id BIGINT NULL AFTER requester_role');
    if (!existingRegularizationColumns.has('shift_start_time')) await pool.query('ALTER TABLE attendance_regularization_requests ADD COLUMN shift_start_time TIME NULL AFTER shift_label');
    if (!existingRegularizationColumns.has('shift_end_time')) await pool.query('ALTER TABLE attendance_regularization_requests ADD COLUMN shift_end_time TIME NULL AFTER shift_start_time');
    if (!existingRegularizationColumns.has('decision_check_in')) await pool.query('ALTER TABLE attendance_regularization_requests ADD COLUMN decision_check_in TIME NULL');
    if (!existingRegularizationColumns.has('decision_check_out')) await pool.query('ALTER TABLE attendance_regularization_requests ADD COLUMN decision_check_out TIME NULL');
    if (!existingRegularizationColumns.has('decision_status')) await pool.query("ALTER TABLE attendance_regularization_requests ADD COLUMN decision_status ENUM('Present', 'Late', 'Absent') NULL");
    await pool.query(`
     CREATE TABLE IF NOT EXISTS profile_documents (
        id BIGINT PRIMARY KEY,
        user_id BIGINT NOT NULL,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(100) NOT NULL,
        data LONGTEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX profile_documents_user_created (user_id, created_at),
        CONSTRAINT profile_documents_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    const [attendanceIndexes] = await pool.query('SHOW INDEX FROM attendance WHERE Key_name = ?', ['attendance_user_date']);
    if (attendanceIndexes.length > 0) {
      const [userIndexes] = await pool.query('SHOW INDEX FROM attendance WHERE Key_name = ?', ['attendance_user_idx']);
      if (userIndexes.length === 0) await pool.query('ALTER TABLE attendance ADD INDEX attendance_user_idx (user_id)');
      await pool.query('ALTER TABLE attendance DROP INDEX attendance_user_date');
    }
    const [attendanceColumns] = await pool.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'attendance'`,
      [config.db.database]
    );
    if (!attendanceColumns.some((column) => column.COLUMN_NAME === 'raw_check_out')) {
      await pool.query('ALTER TABLE attendance ADD COLUMN raw_check_out DATETIME NULL AFTER raw_check_in');
    }
    if (!attendanceColumns.some((column) => column.COLUMN_NAME === 'location_id')) {
      await pool.query('ALTER TABLE attendance ADD COLUMN location_id BIGINT NULL AFTER user_id');
    }
    if (!attendanceColumns.some((column) => column.COLUMN_NAME === 'working_seconds')) {
      await pool.query('ALTER TABLE attendance ADD COLUMN working_seconds INT NOT NULL DEFAULT 0 AFTER working_hours');
    }
    if (!attendanceColumns.some((column) => column.COLUMN_NAME === 'shift_start_time')) {
      await pool.query('ALTER TABLE attendance ADD COLUMN shift_start_time TIME NULL AFTER raw_check_out');
    }
    if (!attendanceColumns.some((column) => column.COLUMN_NAME === 'shift_end_time')) {
      await pool.query('ALTER TABLE attendance ADD COLUMN shift_end_time TIME NULL AFTER shift_start_time');
    }
    if (!attendanceColumns.some((column) => column.COLUMN_NAME === 'status_override')) {
      await pool.query("ALTER TABLE attendance ADD COLUMN status_override ENUM('Present', 'Late', 'Absent') NULL AFTER status");
    }
    await pool.query("UPDATE attendance SET status_override = NULL WHERE status_override = 'Late'");
    await pool.query("ALTER TABLE attendance MODIFY status_override ENUM('Present', 'Late', 'Absent') NULL");
    await pool.query('UPDATE attendance a INNER JOIN users u ON u.id = a.user_id SET a.location_id = u.location_id WHERE a.location_id IS NULL');
    await pool.query(`
      UPDATE attendance
      SET working_seconds = GREATEST(0, IFNULL(TIMESTAMPDIFF(SECOND, raw_check_in, raw_check_out), 0))
      WHERE raw_check_in IS NOT NULL AND raw_check_out IS NOT NULL
    `);
    await pool.query(`
      UPDATE attendance
      SET working_hours = CONCAT(
        FLOOR(working_seconds / 3600), 'h ',
        FLOOR((working_seconds % 3600) / 60), 'm'
      )
      WHERE raw_check_in IS NOT NULL AND raw_check_out IS NOT NULL
    `);
    console.log('MySQL database connected successfully.');
    return pool;
  } catch (error) {
    if (pool) await pool.end().catch(() => {});
    pool = null;
    console.error('Unable to connect to MySQL. The attendance server was not started.', error.message);
    throw error;
  }
}

function getDbPool() {
  return pool;
}

module.exports = {
  ...config,
  initializeDatabase,
  getDbPool
};
