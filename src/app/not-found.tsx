import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-xl shadow-lg border border-gray-100 text-center">
        <div>
          <h2 className="text-6xl font-extrabold text-indigo-600">404</h2>
          <h3 className="mt-4 text-2xl font-bold text-gray-900">Page Not Found</h3>
          <p className="mt-2 text-gray-600">
            Oops! The page you are looking for doesn't exist or has been moved.
          </p>
        </div>
        <div className="mt-8">
          <Link
            href="/"
            className="inline-flex justify-center py-3 px-6 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-600"
          >
            Go back home
          </Link>
        </div>
      </div>
    </div>
  );
}
