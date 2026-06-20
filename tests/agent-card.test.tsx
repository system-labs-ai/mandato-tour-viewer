import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AgentCard } from '@/components/tour/agent-card';

describe('AgentCard', () => {
  it('renders agent name', () => {
    render(
      <AgentCard
        agent={{ name: 'Sara Joubert', phone: '+27821234567' }}
      />,
    );
    expect(screen.getByText('Sara Joubert')).toBeDefined();
  });

  it('WhatsApp link uses correct phone digits', () => {
    render(
      <AgentCard
        agent={{ name: 'Sara Joubert', phone: '+27821234567' }}
      />,
    );
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toContain('27821234567');
  });

  it('renders photo when photoUrl provided', () => {
    render(
      <AgentCard
        agent={{ name: 'Sara Joubert', phone: '+27821234567', photoUrl: '/photo.jpg' }}
      />,
    );
    const img = screen.getByRole('img');
    expect(img.getAttribute('src')).toBe('/photo.jpg');
  });

  it('renders initials fallback when no photoUrl', () => {
    render(
      <AgentCard
        agent={{ name: 'Sara Joubert', phone: '+27821234567' }}
      />,
    );
    expect(screen.getByText('SJ')).toBeDefined();
  });

  it('strips non-digit characters from phone for WhatsApp URL', () => {
    render(
      <AgentCard
        agent={{ name: 'Test', phone: '+27 (82) 123-4567' }}
      />,
    );
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('https://wa.me/27821234567');
  });

  it('opens link in new tab', () => {
    render(
      <AgentCard
        agent={{ name: 'Test', phone: '+27821234567' }}
      />,
    );
    const link = screen.getByRole('link');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });
});
