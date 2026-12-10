CREATE TABLE `wheel_seats` (
	`room` text NOT NULL,
	`seat` integer NOT NULL,
	`rider` text NOT NULL,
	`started_at` integer NOT NULL,
	`ends_at` integer NOT NULL,
	`epoch` integer NOT NULL,
	PRIMARY KEY(`room`, `seat`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `wheel_seats_room_rider` ON `wheel_seats` (`room`,`rider`);