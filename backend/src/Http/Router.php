<?php
declare(strict_types=1);

namespace App\Http;

final class Router
{
    /** @var list<array{method: string, pattern: string, action: callable}> */
    private array $routes = [];

    public function add(string $method, string $path, callable $action): void
    {
        $parts = trim($path, '/');
        $segments = $parts === '' ? [] : explode('/', $parts);
        $regex = [];
        foreach ($segments as $segment) {
            if (preg_match('/^\{([a-z][a-z0-9_]*)\}$/iD', $segment, $match) === 1) {
                $regex[] = '(?P<' . $match[1] . '>[^/]+)';
            } else {
                $regex[] = preg_quote($segment, '~');
            }
        }
        $pattern = '~^/' . implode('/', $regex) . '$~D';
        $this->routes[] = ['method' => strtoupper($method), 'pattern' => $pattern, 'action' => $action];
    }

    public function dispatch(Request $request): Response
    {
        $method = $request->method;
        $path = $request->path;
        $pathExists = false;
        foreach ($this->routes as $route) {
            if (preg_match($route['pattern'], $path, $matches) !== 1) {
                continue;
            }
            if ($route['method'] !== $method) {
                $pathExists = true;
                continue;
            }
            $parameters = array_filter($matches, static fn (int|string $key): bool => is_string($key), ARRAY_FILTER_USE_KEY);
            return ($route['action'])($request->withParameters($parameters));
        }
        return $pathExists
            ? new Response(405, ['message' => 'Method not allowed'])
            : new Response(404, ['message' => 'Not found']);
    }
}
