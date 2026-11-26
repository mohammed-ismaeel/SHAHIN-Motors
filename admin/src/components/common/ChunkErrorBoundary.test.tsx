import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChunkErrorBoundary } from './ChunkErrorBoundary';

const BombComponent = ({
  shouldThrow = false,
  errorMessage = 'Failed to fetch dynamically imported module /assets/VehiclesPage.js',
}: {
  shouldThrow?: boolean;
  errorMessage?: string;
}) => {
  if (shouldThrow) {
    const err = new Error(errorMessage);
    err.name = 'ChunkLoadError';
    throw err;
  }
  return <div data-testid="child-content">Normal Content</div>;
};

describe('ChunkErrorBoundary Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('renders children when no error occurs', () => {
    render(
      <ChunkErrorBoundary>
        <BombComponent shouldThrow={false} />
      </ChunkErrorBoundary>,
    );

    expect(screen.getByTestId('child-content')).toHaveTextContent('Normal Content');
  });

  it('catches chunk load errors and displays localized recovery UI', () => {
    // Suppress console.error in test output
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ChunkErrorBoundary>
        <BombComponent shouldThrow={true} />
      </ChunkErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Application Update Available')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reload Page/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Try Again/i })).toBeInTheDocument();
  });

  it('allows user to attempt retry by clearing error state', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    let throwError = true;
    const DynamicBomb = () => {
      if (throwError) {
        throw new Error('Loading chunk 5 failed.');
      }
      return <div data-testid="recovered-content">Recovered!</div>;
    };

    const { rerender } = render(
      <ChunkErrorBoundary>
        <DynamicBomb />
      </ChunkErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();

    // Fix the error condition and click Try Again
    throwError = false;
    fireEvent.click(screen.getByRole('button', { name: /Try Again/i }));
    rerender(
      <ChunkErrorBoundary>
        <DynamicBomb />
      </ChunkErrorBoundary>,
    );

    expect(screen.getByTestId('recovered-content')).toHaveTextContent('Recovered!');
  });
});
