interface Props {
    loading?: boolean;
    error?: string | null;
    empty?: boolean;
    emptyText?: string;
}

export function StatusView({ loading, error, empty, emptyText = 'Chưa có dữ liệu.' }: Props) {
    if (loading) return <p className="status status-loading">Đang tải dữ liệu...</p>;
    if (error) return <p className="status status-error">⚠ {error}</p>;
    if (empty) return <p className="status status-empty">{emptyText}</p>;
    return null;
}