interface DataStateProps {
  isLoading: boolean;
  error: Error | null;
  children: React.ReactNode;
  empty?: boolean;
  emptyMessage?: string;
}

export const DataState = ({ isLoading, error, children, empty, emptyMessage }: DataStateProps) => {
  if (isLoading) {
    return (
      <div className="card muted center">
        <div className="spinner" />
        <p>Loading…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card error">
        <h4>Something went wrong</h4>
        <p>{error.message}</p>
      </div>
    );
  }

  if (empty) {
    return (
      <div className="card muted center">
        <p>{emptyMessage ?? 'No records yet.'}</p>
      </div>
    );
  }

  return <>{children}</>;
};

