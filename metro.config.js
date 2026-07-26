// metro.config.js
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Keep package "exports" resolution ON globally — required by expo-router's
// dependencies like @radix-ui, which only expose some subpaths via exports.
config.resolver.unstable_enablePackageExports = true;

// But Firebase's "exports" map is broken for React Native and causes
// "Component auth has not been registered yet". So force Firebase specifically
// to resolve via its legacy "main" field instead of "exports".
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'firebase' || moduleName.startsWith('firebase/')) {
    return context.resolveRequest(
      { ...context, unstable_enablePackageExports: false },
      moduleName,
      platform
    );
  }
  return (defaultResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;