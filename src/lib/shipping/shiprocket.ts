/**
 * Indian PIN code validation & optional Shiprocket integration.
 * Never fabricates fictional delivery estimates or courier tracking numbers.
 */

export interface PinCheckResult {
  validFormat: boolean;
  serviceable: boolean;
  message: string;
  estimatedDelivery: string | null;
  courierAvailable: string | null;
}

const INDIAN_PIN_REGEX = /^[1-9][0-9]{5}$/;

export function isValidIndianPin(pin: string): boolean {
  return INDIAN_PIN_REGEX.test(pin.trim());
}

async function getShiprocketToken(): Promise<string | null> {
  const email = process.env.SHIPROCKET_EMAIL;
  const password = process.env.SHIPROCKET_PASSWORD;
  if (!email || !password) return null;

  try {
    const res = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.token || null;
  } catch {
    return null;
  }
}

export async function checkPinServiceability(
  deliveryPin: string,
  pickupPin = '400001'
): Promise<PinCheckResult> {
  const cleanPin = deliveryPin.trim();
  if (!isValidIndianPin(cleanPin)) {
    return {
      validFormat: false,
      serviceable: false,
      message: 'Please enter a valid 6-digit Indian PIN code.',
      estimatedDelivery: null,
      courierAvailable: null,
    };
  }

  const token = await getShiprocketToken();
  if (!token) {
    // Shiprocket not configured yet — confirm valid Indian PIN format without fabricating ETA
    return {
      validFormat: true,
      serviceable: true,
      message: 'Valid Indian PIN code. Live courier ETA will appear once Shiprocket is connected in store settings.',
      estimatedDelivery: null,
      courierAvailable: null,
    };
  }

  try {
    const url = `https://apiv2.shiprocket.in/v1/external/courier/serviceability/?pickup_postcode=${pickupPin}&delivery_postcode=${cleanPin}&weight=0.5&cod=0`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) {
      return {
        validFormat: true,
        serviceable: false,
        message: 'Unable to verify courier serviceability right now.',
        estimatedDelivery: null,
        courierAvailable: null,
      };
    }
    const data = await res.json();
    const couriers = data?.data?.available_courier_companies || [];
    if (couriers.length === 0) {
      return {
        validFormat: true,
        serviceable: false,
        message: 'No couriers currently available for this PIN code.',
        estimatedDelivery: null,
        courierAvailable: null,
      };
    }

    const best = couriers[0];
    return {
      validFormat: true,
      serviceable: true,
      message: 'Delivery available to this PIN code.',
      estimatedDelivery: best.etd || null,
      courierAvailable: best.courier_name || null,
    };
  } catch {
    return {
      validFormat: true,
      serviceable: false,
      message: 'Courier serviceability check failed.',
      estimatedDelivery: null,
      courierAvailable: null,
    };
  }
}
