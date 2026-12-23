import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import apiClient from '../api/client';
import { extractErrorMessage } from '../utils/formatters';
import VenueImage from '../components/ui/VenueImage';

describe('API client security & reliability defaults', () => {
  it('configures credentials, timeout, and X-Requested-With CSRF header', () => {
    expect(apiClient.defaults.withCredentials).toBe(true);
    expect(apiClient.defaults.timeout).toBe(15000);
    expect(apiClient.defaults.headers['X-Requested-With']).toBe('XMLHttpRequest');
  });

  it('formats timeout and network errors cleanly for users', () => {
    expect(extractErrorMessage({ code: 'ECONNABORTED', message: 'timeout of 15000ms exceeded' })).toBe(
      'Request timed out. Please check your connection and try again.'
    );
    expect(extractErrorMessage({ code: 'ERR_NETWORK', message: 'Network Error' })).toContain(
      'Unable to reach the server'
    );
  });
});

describe('VenueImage loading priority', () => {
  it('uses eager loading and high fetchPriority for hero priority images', () => {
    render(<VenueImage src="https://res.cloudinary.com/demo/image/upload/sample.jpg" alt="Hero hall" priority />);
    const img = screen.getByRole('img', { name: 'Hero hall' });
    expect(img).toHaveAttribute('loading', 'eager');
    expect(img).toHaveAttribute('fetchpriority', 'high');
    expect(img).toHaveAttribute('decoding', 'sync');
  });

  it('uses lazy loading and async decoding by default for non-hero images', () => {
    render(<VenueImage src="https://res.cloudinary.com/demo/image/upload/sample.jpg" alt="Card hall" />);
    const img = screen.getByRole('img', { name: 'Card hall' });
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveAttribute('decoding', 'async');
  });
});
