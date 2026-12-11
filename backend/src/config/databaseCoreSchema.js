async function initializeCoreSchema(pool, databaseName) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT PRIMARY KEY,
      username VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('superadmin', 'admin', 'employee') NOT NULL DEFAULT 'employee',
      name VARCHAR(150) NOT NULL,
      position VARCHAR(150) NOT NULL,
      age INT NULL,
      employee_code VARCHAR(50) NULL UNIQUE,
      location_id BIGINT NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS employee_leave_entitlements (
      user_id BIGINT NOT NULL,
      leave_year SMALLINT NOT NULL,
      paid_days SMALLINT UNSIGNED NOT NULL DEFAULT 12,
      unpaid_days SMALLINT UNSIGNED NOT NULL DEFAULT 0,
      birthday_days SMALLINT UNSIGNED NOT NULL DEFAULT 1,
      paternity_days SMALLINT UNSIGNED NOT NULL DEFAULT 15,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, leave_year),
      CONSTRAINT leave_entitlements_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
  await pool.query(`
    INSERT INTO employee_leave_entitlements (user_id, leave_year)
    SELECT id, YEAR(CURDATE()) FROM users WHERE role = 'employee'
    ON DUPLICATE KEY UPDATE user_id = VALUES(user_id)
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS leave_requests (
      id BIGINT PRIMARY KEY,
      requester_id BIGINT NOT NULL,
      reviewer_id BIGINT NOT NULL,
      requester_role ENUM('employee', 'admin') NOT NULL,
      leave_type ENUM('paid', 'unpaid', 'birthday', 'paternity') NOT NULL,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      days SMALLINT UNSIGNED NOT NULL,
      reason VARCHAR(1000) NOT NULL,
      status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
      reviewer_reason VARCHAR(1000) NULL,
      requester_notified BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      decided_at DATETIME NULL,
      INDEX leave_reviewer_status (reviewer_id, status),
      INDEX leave_requester_created (requester_id, created_at),
      CONSTRAINT leave_requester_fk FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT leave_reviewer_fk FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public_holidays (
      id BIGINT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      holiday_date DATE NOT NULL,
      description VARCHAR(500) NULL,
      created_by BIGINT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY public_holidays_date_name (holiday_date, name),
      INDEX public_holidays_date (holiday_date),
      CONSTRAINT public_holidays_creator_fk FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS locations (
      id BIGINT PRIMARY KEY,
      name VARCHAR(150) NOT NULL UNIQUE,
      building_number VARCHAR(100) NULL,
      city VARCHAR(150) NULL,
      district VARCHAR(150) NULL,
      state VARCHAR(150) NULL,
      pin_code VARCHAR(20) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  const [locationColumns] = await pool.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'locations'`,
    [databaseName]
  );
  const existingLocationColumns = new Set(locationColumns.map((column) => column.COLUMN_NAME));
  if (!existingLocationColumns.has('building_number')) await pool.query('ALTER TABLE locations ADD COLUMN building_number VARCHAR(100) NULL');
  if (!existingLocationColumns.has('city')) await pool.query('ALTER TABLE locations ADD COLUMN city VARCHAR(150) NULL');
  if (!existingLocationColumns.has('district')) await pool.query('ALTER TABLE locations ADD COLUMN district VARCHAR(150) NULL');
  if (!existingLocationColumns.has('state')) await pool.query('ALTER TABLE locations ADD COLUMN state VARCHAR(150) NULL');
  if (!existingLocationColumns.has('pin_code')) await pool.query('ALTER TABLE locations ADD COLUMN pin_code VARCHAR(20) NULL');
  if (!existingLocationColumns.has('country_code')) await pool.query('ALTER TABLE locations ADD COLUMN country_code CHAR(2) NULL');
  if (!existingLocationColumns.has('country_name')) await pool.query('ALTER TABLE locations ADD COLUMN country_name VARCHAR(100) NULL');
  if (!existingLocationColumns.has('time_zone')) await pool.query('ALTER TABLE locations ADD COLUMN time_zone VARCHAR(64) NULL');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS shifts (
      id BIGINT PRIMARY KEY,
      location_id BIGINT NULL,
      name VARCHAR(100) NOT NULL,
      start_time TIME NOT NULL,
      end_time TIME NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT shifts_location_fk FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE,
      UNIQUE KEY shifts_location_name (location_id, name)
    )
  `);
  await pool.query('ALTER TABLE shifts MODIFY location_id BIGINT NULL');
}

module.exports = initializeCoreSchema;