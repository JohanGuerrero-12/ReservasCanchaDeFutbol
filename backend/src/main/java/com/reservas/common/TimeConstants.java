package com.reservas.common;

import java.time.ZoneId;
import java.time.ZonedDateTime;

public final class TimeConstants {
    public static final ZoneId BOGOTA_ZONE = ZoneId.of("America/Bogota");

    private TimeConstants() {
    }

    public static ZonedDateTime nowBogota() {
        return ZonedDateTime.now(BOGOTA_ZONE);
    }
}
