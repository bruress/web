<?php
declare(strict_types=1);

namespace App\Http;

final class Router
{
    /** @var list<array{method: string, pattern: string, controller: Controller}> */
    private array $routes = [];

    public function add(string $method, string $path, Controller $controller): void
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
        $this->routes[] = ['method' => strtoupper($method), 'pattern' => $pattern, 'controller' => $controller];
    }

    /** @return array{status: int, body: array} */
    public function dispatch(string $method, string $path): array
    {
        $method = strtoupper($method);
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
            return ['status' => 200, 'body' => $route['controller']->handle($parameters)];
        }
        return $pathExists
            ? ['status' => 405, 'body' => ['message' => 'Method not allowed']]
            : ['status' => 404, 'body' => ['message' => 'Not found']];
    }
}
