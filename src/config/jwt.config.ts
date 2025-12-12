export default () => ({
  accessSecret: process.env.JWT_ACCESS_SECRET || 'default_jwt_secret',
  refreshSecret: process.env.JWT_REFRESH_SECRET || 'default_jwt_refresh_secret',
  accessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  refreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
});
