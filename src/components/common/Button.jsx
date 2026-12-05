export default function Button({
  variant = 'primary', // 'primary' | 'outline'
  size = 'md', // 'md' | 'sm'
  block = false,
  type = 'button',
  className = '',
  children,
  ...rest
}) {
  const classes = [
    'k-btn',
    `k-btn--${variant}`,
    size === 'sm' ? 'k-btn--sm' : '',
    block ? 'k-btn--block' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
