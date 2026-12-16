interface ToolbarProps {
  title: string;
}

export function Toolbar({ title }: ToolbarProps) {
  return (
    <div className="app-toolbar">
      <div>
        <h1 className="page-heading">{title}</h1>
        <div className="breadcrumb">
          <span>Dunia Photo Studio</span>
          <span className="sep">•</span>
          <span>{title}</span>
        </div>
      </div>
    </div>
  );
}

