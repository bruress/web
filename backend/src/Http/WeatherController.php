<?php
declare(strict_types=1);

namespace App\Http;

use App\External\ExternalServiceException;
use App\External\WeatherProvider;
use App\Http\Validators\Text;
use App\Session\Auth;

final class WeatherController extends Controller
{
    public function __construct(private readonly Auth $auth, private readonly WeatherProvider $weather)
    {
    }

    public function current(Request $request): Response
    {
        $context = $this->auth->requireUser($request);
        $context->close();
        $city = $request->query['city'] ?? null;
        $error = (new Text(2, 80))->error($city);
        if ($error !== null) {
            throw new HttpException(422, ['message' => 'Validation failed', 'errors' => ['city' => $error]]);
        }
        try {
            $result = $this->weather->current(trim($city));
        } catch (ExternalServiceException $exception) {
            throw new HttpException(502, ['message' => 'Weather service unavailable']);
        }
        if ($result === null) {
            throw new HttpException(404, ['message' => 'City not found']);
        }
        return new Response(200, ['weather' => $result]);
    }
}
