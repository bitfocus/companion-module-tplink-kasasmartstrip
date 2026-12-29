# TP-Link Kasa Smart LED Strip

Controls TP-Link Kasa smart LED light strips over the local network.

## Setup

1. Set the number of strips.
2. Enter the address of each strip. The alias is optional, and renames the strip.
3. Set an update interval to notice changes made elsewhere, such as in the Kasa app. With 0, the module only asks for the state of a strip after it has sent a command.

A strip can handle only a few requests at a time, so don't make the interval shorter than you need.

## Actions

- Power on, off and toggle
- Brightness, and brightness up or down for as long as a button is held
- White color temperature
- Color, with a color picker or by hue, saturation and brightness
- Predefined lighting effects

There are ready-made buttons for all of these.

## Feedbacks

- **Power State** is active when a strip is on or off.
- **Show Strip Color** gives the button the color of a strip.

## Variables

Each strip has its own variables, which end in the number of the strip. `power1` is the power state of strip 1, for example.
They cover the status, power, color, brightness, current effect, alias, model and versions of the strip.

## Experimental features

With experimental features turned on, a custom effect that was made in the Kasa app can be saved and used on other strips.
Saved effects are forgotten when the connection or Companion restarts.
These features may not work with your strip, or may cause it to lock up.
