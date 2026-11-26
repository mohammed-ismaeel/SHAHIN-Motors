import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from './Button';
import { describe, it, expect, vi } from 'vitest';

describe('Button UI Component', () => {
  it('renders children and default primary styles', () => {
    render(<Button>Click Me</Button>);
    const button = screen.getByRole('button', { name: /click me/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('bg-racing-red');
  });

  it('renders secondary variant and size classes properly', () => {
    render(
      <Button variant="secondary" size="lg">
        Secondary Button
      </Button>,
    );
    const button = screen.getByRole('button', { name: /secondary button/i });
    expect(button).toHaveClass('bg-obsidian-800');
    expect(button).toHaveClass('text-base');
  });

  it('handles loading state with spinner and disabled behavior', () => {
    render(<Button isLoading>Submit</Button>);
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button.querySelector('svg')).toBeInTheDocument();
  });

  it('handles onClick callback', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click</Button>);

    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
