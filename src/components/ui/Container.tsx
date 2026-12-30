import { cn } from '@/lib/utils';

type ContainerProps = React.ComponentPropsWithoutRef<'div'> & {
  size?: 'default' | 'wide' | 'narrow';
};

const sizes = {
  narrow: 'max-w-3xl',
  default: 'max-w-[88rem]',
  wide: 'max-w-[104rem]',
} as const;

export function Container({ size = 'default', className, ...props }: ContainerProps) {
  return <div className={cn('mx-auto w-full px-6 sm:px-8 lg:px-12', sizes[size], className)} {...props} />;
}
