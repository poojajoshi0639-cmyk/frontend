async function initializeOrganizationSchema(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS organization_settings (
      id TINYINT PRIMARY KEY,
      company_name VARCHAR(150) NOT NULL DEFAULT 'Attendance System',
      country_code CHAR(2) NULL,
      country_name VARCHAR(100) NULL,
      time_zone VARCHAR(64) NOT NULL,
      logo_mime_type VARCHAR(100) NULL,
      logo_data LONGTEXT NULL,
      timezone_display VARCHAR(20) NOT NULL DEFAULT '24h',
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  const [columns] = await pool.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'organization_settings'`
  );
  if (!columns.some((column) => column.COLUMN_NAME === 'timezone_display')) {
    await pool.query("ALTER TABLE organization_settings ADD COLUMN timezone_display VARCHAR(20) NOT NULL DEFAULT '24h'");
  }
  const defaultTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  await pool.query(
    `INSERT INTO organization_settings (id, company_name, time_zone)
     VALUES (1, 'Attendance System', ?)
     ON DUPLICATE KEY UPDATE id = VALUES(id)`,
    [defaultTimeZone]
  );
}

module.exports = initializeOrganizationSchema;