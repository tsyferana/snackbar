import { describe, expect, it } from 'vitest';
import type { RouteLocationNormalized } from 'vue-router';
import { appScrollBehavior, evaluateRouteAccess, routes } from '@/router';

function makeRoute(
  path: string,
  meta: RouteLocationNormalized['meta'] = {},
  hash = '',
): RouteLocationNormalized {
  return {
    path,
    name: 'test',
    params: {},
    query: {},
    hash,
    fullPath: path + hash,
    matched: [],
    redirectedFrom: undefined,
    meta,
  };
}

describe('router guards & scrollBehavior', () => {
  it('redirects unauthenticated users appropriately', () => {
    expect(
      evaluateRouteAccess(makeRoute('/menu', { requiresAuth: true, roles: ['CLIENT'] }), false, null),
    ).toBe('/?selectTable=1');

    expect(
      evaluateRouteAccess(
        makeRoute('/admin/dashboard', { requiresAuth: true, roles: ['ADMIN', 'AGENT'] }),
        false,
        null,
      ),
    ).toBe('/login');
  });

  it('enforces role restrictions for CLIENT, AGENT, and ADMIN', () => {
    const clientToAdmin = makeRoute('/admin/orders', {
      requiresAuth: true,
      roles: ['ADMIN', 'AGENT'],
    });
    expect(evaluateRouteAccess(clientToAdmin, true, 'CLIENT')).toBe('/menu');

    const agentToTables = makeRoute('/admin/tables', {
      requiresAuth: true,
      roles: ['ADMIN'],
    });
    expect(evaluateRouteAccess(agentToTables, true, 'AGENT')).toBe('/admin/dashboard');
    expect(evaluateRouteAccess(agentToTables, true, 'ADMIN')).toBeNull();

    const clientToMenu = makeRoute('/menu', {
      requiresAuth: true,
      roles: ['CLIENT'],
    });
    expect(evaluateRouteAccess(clientToMenu, true, 'CLIENT')).toBeNull();

    const ordersRouteDef = routes.find((r) => r.path === '/orders');
    expect(ordersRouteDef).toBeDefined();
    expect(ordersRouteDef?.name).toBe('my-orders');
    expect(ordersRouteDef?.meta?.roles).toEqual(['CLIENT']);

    const toMyOrders = makeRoute('/orders', {
      requiresAuth: true,
      roles: ['CLIENT'],
    });
    expect(evaluateRouteAccess(toMyOrders, false, null)).toBe('/?selectTable=1');
    expect(evaluateRouteAccess(toMyOrders, true, 'ADMIN')).toBe('/admin/dashboard');
    expect(evaluateRouteAccess(toMyOrders, true, 'AGENT')).toBe('/admin/dashboard');
    expect(evaluateRouteAccess(toMyOrders, true, 'CLIENT')).toBeNull();

    const settingsRouteDef = routes.find((r) => r.path === '/admin/settings');
    expect(settingsRouteDef).toBeDefined();
    expect(settingsRouteDef?.meta?.roles).toEqual(['ADMIN']);

    const toSettings = makeRoute('/admin/settings', {
      requiresAuth: true,
      roles: ['ADMIN'],
    });
    expect(evaluateRouteAccess(toSettings, false, null)).toBe('/login');
    expect(evaluateRouteAccess(toSettings, true, 'CLIENT')).toBe('/menu');
    expect(evaluateRouteAccess(toSettings, true, 'AGENT')).toBe('/admin/dashboard');
    expect(evaluateRouteAccess(toSettings, true, 'ADMIN')).toBeNull();
  });

  it('restores saved position, scrolls to top on new route, or offsets hash anchors', () => {
    const toHome = makeRoute('/');
    const fromMenu = makeRoute('/menu');

    expect(appScrollBehavior(toHome, fromMenu, { left: 0, top: 320 })).toEqual({
      left: 0,
      top: 320,
    });

    expect(appScrollBehavior(toHome, fromMenu, null)).toEqual({
      top: 0,
      behavior: 'smooth',
    });

    const toHash = makeRoute('/', {}, '#signatures');
    expect(appScrollBehavior(toHash, fromMenu, null)).toEqual({
      el: '#signatures',
      top: 90,
      behavior: 'smooth',
    });
  });
});
