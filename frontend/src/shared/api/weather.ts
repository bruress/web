import { request } from './client'

export interface Weather {
  city: string
  country: string
  temperature_c: number
  humidity_percent: number
  weather_code: number
  observed_at: string
}

export const weatherApi = {
  async current(city: string): Promise<Weather> {
    return (
      await request<{ weather: Weather }>(
        `/api/weather?city=${encodeURIComponent(city)}`,
      )
    ).weather
  },
}
