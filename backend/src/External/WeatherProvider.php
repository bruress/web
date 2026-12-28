<?php
declare(strict_types=1);

namespace App\External;

final class WeatherProvider
{
    public function __construct(private readonly HttpClient $client)
    {
    }

    /** @return array<string, mixed>|null */
    public function current(string $city): ?array
    {
        $places = $this->client->requestJson('GET', 'open_meteo', 'geocode',
            'https://geocoding-api.open-meteo.com/v1/search?name=' . rawurlencode($city) . '&count=1&language=ru');
        $place = $places['results'][0] ?? null;
        if ($place === null) {
            return null;
        }
        if (!is_array($place) || !is_numeric($place['latitude'] ?? null) || !is_numeric($place['longitude'] ?? null) ||
            !is_string($place['name'] ?? null) || !is_string($place['country'] ?? null)) {
            throw new ExternalServiceException('Weather service returned invalid location data');
        }
        $latitude = (float) $place['latitude'];
        $longitude = (float) $place['longitude'];
        if ($latitude < -90 || $latitude > 90 || $longitude < -180 || $longitude > 180) {
            throw new ExternalServiceException('Weather service returned invalid coordinates');
        }
        $forecast = $this->client->requestJson('GET', 'open_meteo', 'forecast',
            'https://api.open-meteo.com/v1/forecast?latitude=' . rawurlencode((string) $latitude) .
            '&longitude=' . rawurlencode((string) $longitude) .
            '&current=temperature_2m,relative_humidity_2m,weather_code&timezone=auto');
        $current = $forecast['current'] ?? null;
        if (!is_array($current) || !is_numeric($current['temperature_2m'] ?? null) ||
            !is_numeric($current['relative_humidity_2m'] ?? null) || !is_numeric($current['weather_code'] ?? null) ||
            !is_string($current['time'] ?? null)) {
            throw new ExternalServiceException('Weather service returned invalid forecast data');
        }
        return [
            'city' => $place['name'],
            'country' => $place['country'],
            'temperature_c' => (float) $current['temperature_2m'],
            'humidity_percent' => (int) $current['relative_humidity_2m'],
            'weather_code' => (int) $current['weather_code'],
            'observed_at' => $current['time'],
        ];
    }
}
