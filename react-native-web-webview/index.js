// Shim for `react-native-web-webview` used by some libraries on web (e.g., react-native-youtube-iframe)
// Delegate to `react-native-webview` which is already a project dependency.

try {
  const RNWebView = require('react-native-webview');
  // prefer default export if present
  const WebView = RNWebView && (RNWebView.default || RNWebView);
  // Export both the component as default and named WebView so both import styles work
  module.exports = WebView;
  module.exports.WebView = WebView;
} catch (err) {
  // If react-native-webview isn't available for some reason, export a harmless stub
  const React = require('react');
  const { View } = require('react-native');
  const Stub = (props) => React.createElement(View, props, React.createElement(View, { style: { padding: 12 } }, "WebView unavailable"));
  module.exports = Stub;
  module.exports.WebView = Stub;
}
