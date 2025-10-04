# ELD Compliance Calculator

A full-stack Next.js application for calculating truck driver routes with Hours of Service (HOS) compliance and generating official DOT daily log sheets.

## Features

- **Trip Planning**: Input current location, pickup, drop-off, and current cycle hours
- **Route Calculation**: Automatically calculates optimal routes with required stops
- **HOS Compliance**: Ensures compliance with DOT 70hrs/8days regulations for property-carrying drivers
- **Automatic Rest Stops**: Calculates required rest breaks and sleeper berth periods
- **Fuel Stops**: Adds fuel stops every 1,000 miles
- **Daily Log Sheets**: Generates official DOT-style ELD logs with canvas drawing
- **Downloadable Logs**: Export all daily logs as PNG images

## Regulations Implemented

- **11-Hour Driving Limit**: Maximum 11 hours of driving after 10 consecutive hours off duty
- **14-Hour On-Duty Limit**: Maximum 14-hour work window
- **70-Hour/8-Day Cycle**: Maximum 70 hours on duty over 8 consecutive days
- **30-Minute Break**: Required after 8 hours of driving
- **10-Hour Rest**: Required between duty periods

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **UI Components**: shadcn/ui
- **Canvas Drawing**: HTML5 Canvas for ELD logs

## Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Run development server: `npm run dev`
4. Open [http://localhost:3000](http://localhost:3000)

## Deployment

This app is optimized for deployment on Vercel:

\`\`\`bash
vercel deploy
\`\`\`

## Future Enhancements

- Real map integration (Mapbox/Google Maps)
- Geocoding API for accurate distances
- Real-time traffic data
- Weather conditions
- Truck-specific routing
- PDF export for log sheets
- Multi-driver support
- Fleet management features

## License

MIT
