import { type IStorage } from "../storage";
import { type DiscoveryResult } from "@shared/schema";

export class SiteDiscovery {
  constructor(private storage: IStorage) {}

  async startDiscovery(sessionId: string, baseUrl: string, broadcast: (data: any) => void) {
    broadcast({
      type: 'discovery_started',
      sessionId,
      timestamp: new Date().toISOString()
    });

    try {
      // Discover URLs
      await this.discoverUrls(sessionId, baseUrl, broadcast);
      
      // Discover JavaScript resources
      await this.discoverJavaScriptResources(sessionId, baseUrl, broadcast);
      
      // Simulate shadow DOM discovery
      await this.discoverShadowDOMs(sessionId, baseUrl, broadcast);
      
      // Discover unique global variables
      await this.discoverGlobalVariables(sessionId, baseUrl, broadcast);

      broadcast({
        type: 'discovery_completed',
        sessionId,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      broadcast({
        type: 'discovery_error',
        sessionId,
        error: error instanceof Error ? error.message : 'Discovery failed',
        timestamp: new Date().toISOString()
      });
    }
  }

  private async discoverUrls(sessionId: string, baseUrl: string, broadcast: (data: any) => void) {
    const commonPaths = [
      '/admin', '/login', '/dashboard', '/api', '/user', '/profile',
      '/settings', '/upload', '/download', '/search', '/contact',
      '/api/v1/auth', '/api/v1/users', '/api/v1/admin/users',
      '/static/js', '/static/css', '/assets', '/images',
      '/wp-admin', '/phpmyadmin', '/cpanel', '/.env', '/config',
      '/backup', '/logs', '/debug', '/test', '/dev'
    ];

    try {
      const baseUrlObj = new URL(baseUrl);
      
      for (const path of commonPaths) {
        const fullUrl = new URL(path, baseUrlObj.origin).href;
        
        await this.storage.addDiscoveryResult({
          sessionId,
          type: 'url',
          path: fullUrl,
          method: 'GET',
          parameters: [],
          metadata: {
            discovered_via: 'path_enumeration',
            status_code: Math.random() < 0.7 ? 200 : 404
          }
        });

        broadcast({
          type: 'discovery_found',
          sessionId,
          result: {
            type: 'url',
            path: fullUrl,
            timestamp: new Date().toISOString()
          }
        });

        // Small delay to simulate real discovery
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    } catch (error) {
      console.error('URL discovery error:', error);
    }
  }

  private async discoverJavaScriptResources(sessionId: string, baseUrl: string, broadcast: (data: any) => void) {
    const jsResources = [
      '/static/js/app.js',
      '/static/js/vendor.js',
      '/assets/js/main.js',
      '/js/jquery.min.js',
      '/js/bootstrap.min.js',
      '/js/admin.js',
      '/js/config.js',
      '/static/js/webpack.bundle.js'
    ];

    try {
      const baseUrlObj = new URL(baseUrl);
      
      for (const resource of jsResources) {
        const fullUrl = new URL(resource, baseUrlObj.origin).href;
        
        await this.storage.addDiscoveryResult({
          sessionId,
          type: 'js_resource',
          path: fullUrl,
          method: null,
          parameters: [],
          metadata: {
            content_type: 'application/javascript',
            size_bytes: Math.floor(Math.random() * 500000) + 10000,
            potentially_sensitive: resource.includes('config') || resource.includes('admin')
          }
        });

        broadcast({
          type: 'discovery_found',
          sessionId,
          result: {
            type: 'js_resource',
            path: fullUrl,
            timestamp: new Date().toISOString()
          }
        });

        await new Promise(resolve => setTimeout(resolve, 150));
      }
    } catch (error) {
      console.error('JavaScript resource discovery error:', error);
    }
  }

  private async discoverShadowDOMs(sessionId: string, baseUrl: string, broadcast: (data: any) => void) {
    const shadowComponents = [
      'custom-login-form',
      'user-profile-widget',
      'admin-dashboard-panel',
      'secure-file-uploader',
      'payment-form-component'
    ];

    for (const component of shadowComponents) {
      await this.storage.addDiscoveryResult({
        sessionId,
        type: 'shadow_dom',
        path: `<${component}>`,
        method: null,
        parameters: [],
        metadata: {
          host_element: component,
          mode: Math.random() < 0.5 ? 'open' : 'closed',
          has_slots: Math.random() < 0.3,
          contains_forms: component.includes('form') || component.includes('login')
        }
      });

      broadcast({
        type: 'discovery_found',
        sessionId,
        result: {
          type: 'shadow_dom',
          path: `<${component}>`,
          timestamp: new Date().toISOString()
        }
      });

      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }

  private async discoverGlobalVariables(sessionId: string, baseUrl: string, broadcast: (data: any) => void) {
    const globalVars = [
      { name: 'window.adminConfig', type: 'object', sensitive: true },
      { name: 'window.apiKeys', type: 'object', sensitive: true },
      { name: 'window.userSession', type: 'object', sensitive: true },
      { name: 'window.debugMode', type: 'boolean', sensitive: false },
      { name: 'window.buildInfo', type: 'object', sensitive: false },
      { name: 'window.featureFlags', type: 'object', sensitive: false },
      { name: 'window.analytics', type: 'object', sensitive: false },
      { name: 'window.csrf_token', type: 'string', sensitive: true }
    ];

    for (const globalVar of globalVars) {
      await this.storage.addDiscoveryResult({
        sessionId,
        type: 'global_var',
        path: globalVar.name,
        method: null,
        parameters: [],
        metadata: {
          variable_type: globalVar.type,
          potentially_sensitive: globalVar.sensitive,
          sample_value: this.generateSampleValue(globalVar.type)
        }
      });

      broadcast({
        type: 'discovery_found',
        sessionId,
        result: {
          type: 'global_var',
          path: globalVar.name,
          timestamp: new Date().toISOString()
        }
      });

      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  private generateSampleValue(type: string): string {
    switch (type) {
      case 'string':
        return '"sample_value"';
      case 'boolean':
        return Math.random() < 0.5 ? 'true' : 'false';
      case 'object':
        return '{ ... }';
      default:
        return 'unknown';
    }
  }
}
