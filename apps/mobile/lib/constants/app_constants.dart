/// App-wide constants
class AppConstants {
  AppConstants._();

  /// Expected Bridge Server version (from packages/bridge/package.json)
  /// Used to check if the server needs updating
  static const String expectedBridgeVersion = '1.133.0';

  /// Maximum number of machines to keep in history
  /// Favorites are always kept, non-favorites are pruned by lastConnected
  static const int maxMachineHistory = 50;

  /// Default project path on remote machines (for SSH update commands)
  static const String defaultProjectPath = '~/Workspace/ccpocket';

  // ── External links ──

  /// Install landing page (redirects to App Store / Play Store on mobile)
  static const String installUrl =
      'https://github.com/zwthys-cyber/ccpocket/releases';

  /// Primary share URL — uses install page for better mobile conversion
  static const String shareUrl = installUrl;

  /// Dedicated macOS download landing page (1-click DMG download)
  static const String macOSDownloadUrl = 'https://sozoro.k9i.app/mac';

  /// Official quick-start documentation (English)
  static const String docsGettingStartedEnUrl =
      'https://sozoro.k9i.app/docs/getting-started/';

  /// Official quick-start documentation (Japanese)
  static const String docsGettingStartedJaUrl =
      'https://sozoro.k9i.app/ja/docs/getting-started/';

  /// Official troubleshooting guide (English)
  static const String docsTroubleshootingEnUrl =
      'https://sozoro.k9i.app/docs/troubleshooting/';

  /// Official troubleshooting guide (Japanese)
  static const String docsTroubleshootingJaUrl =
      'https://sozoro.k9i.app/ja/docs/troubleshooting/';

  /// Returns the locale-appropriate official quick-start docs URL.
  static String docsUrlForLocale(String languageCode) =>
      languageCode == 'ja' ? docsGettingStartedJaUrl : docsGettingStartedEnUrl;

  /// Returns the locale-appropriate official troubleshooting docs URL.
  static String troubleshootingUrlForLocale(String languageCode) =>
      languageCode == 'ja'
      ? docsTroubleshootingJaUrl
      : docsTroubleshootingEnUrl;

  /// GitHub repository URL
  static const String githubUrl = 'https://github.com/zwthys-cyber/ccpocket';

  /// GitHub Releases filtered to macOS desktop builds (legacy fallback)
  static const String macOSReleasesUrl =
      'https://github.com/zwthys-cyber/ccpocket/releases?q=macos';

  /// Homebrew Cask install command for Sozoro for macOS
  static const String macOSHomebrewCommand = 'brew install --cask sozoro';

  /// Tailscale official website
  static const String tailscaleUrl = 'https://tailscale.com/';

  /// App Store URL (iOS)
  static const String appStoreUrl =
      'https://github.com/zwthys-cyber/ccpocket/releases?q=trollstore';

  /// Play Store URL (Android)
  static const String playStoreUrl =
      'https://github.com/zwthys-cyber/ccpocket/releases?q=android';

  /// Public privacy policy page
  static const String privacyPolicyUrl =
      'https://github.com/zwthys-cyber/ccpocket/blob/main/PRIVACY_POLICY.md';

  /// Public Korean privacy policy page
  static const String privacyPolicyKoUrl =
      'https://github.com/zwthys-cyber/ccpocket/blob/main/PRIVACY_POLICY.ko.md';

  /// Apple standard EULA for auto-renewable subscriptions
  static const String termsOfUseUrl =
      'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
}
