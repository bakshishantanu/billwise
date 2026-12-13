import { beforeEach, describe, expect, it, vi } from 'vitest';
import { endSession, expireSession, getSession, startSession, subscribeToSession } from './session.js';

describe('session', () => {
  beforeEach(() => {
    endSession();
  });

  it('keeps the token in sessionStorage', () => {
    startSession('token-1');

    expect(getSession()).toEqual({ token: 'token-1', ended: null });
    expect(sessionStorage.getItem('billwise.token')).toBe('token-1');
  });

  it('forgets the token when the user signs out', () => {
    startSession('token-1');
    endSession();

    expect(getSession()).toEqual({ token: null, ended: 'signed out' });
    expect(sessionStorage).toHaveLength(0);
  });

  it('remembers that the server ended the session', () => {
    startSession('token-1');
    expireSession('token-1');

    expect(getSession()).toEqual({ token: null, ended: 'expired' });
  });

  it('ignores a late answer to an earlier session', () => {
    startSession('token-1');
    startSession('token-2');
    expireSession('token-1');

    expect(getSession().token).toBe('token-2');
  });

  it('tells its subscribers about every change', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToSession(listener);
    startSession('token-1');
    endSession();
    unsubscribe();
    startSession('token-2');

    expect(listener).toHaveBeenCalledTimes(2);
  });
});
