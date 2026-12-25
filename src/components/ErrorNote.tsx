export function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="my-3 rounded-md border-2 border-bad bg-card p-3 text-sm text-bad">
      {message}
    </p>
  )
}
