/// The app talks only to the deployed server (VPS). The address is fixed in
/// the build and cannot be changed from inside the app.
class ApiConfig {
  static const host = '217.76.53.136:3095';

  static const baseUrl = 'http://$host/api';
}
