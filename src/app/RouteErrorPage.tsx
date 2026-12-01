import {isRouteErrorResponse, Link, useRouteError} from "react-router-dom";

export function RouteErrorPage() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
   ? `${error.status} ${error.statusText}`
   : error instanceof Error
     ? error.message
     : "An unexpected error occurred.";

  return (
    <main>
        <div className="flex flex-col items-center justify-center min-h-screen bg-background">
            <h1 className="text-4xl font-bold text-foreground mb-4">Oops!</h1>
            <p className="text-lg text-muted-foreground mb-8">{message}</p>
            <Link to="/" className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition">
                Go Back Home
            </Link>
        </div>
    </main>
  )
};   
