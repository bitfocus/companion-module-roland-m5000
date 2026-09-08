function applyConfigDefaults(config) {
  config = config || {};

  if (config.log_fader_move_enabled === undefined) {
    config.log_fader_move_enabled = true;
  }
  if (config.polling_enabled === undefined) {
    config.polling_enabled = true;
  }
  if (config.range_errors_enabled === undefined) {
    config.range_errors_enabled = false;
  }
  if (config.poll_interval === undefined) {
    // Preserve the value written by an older development build, if present.
    config.poll_interval =
      config.polling_interval !== undefined ? config.polling_interval : 500;
  }
  if (config.rf_increment === undefined) {
    config.rf_increment = 1.5;
  }
  if (config.model === undefined) {
    config.model = "M-5000";
  }

  return config;
}

module.exports = applyConfigDefaults;
