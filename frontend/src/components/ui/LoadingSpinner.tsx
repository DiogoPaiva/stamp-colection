type Props = {
  size?: 'small' | 'medium';
  label?: string;
};

export default function LoadingSpinner({ size = 'medium', label }: Props) {
  return <span
    className={`loading-spinner loading-spinner-${size}`}
    role={label ? 'status' : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
  />;
}
