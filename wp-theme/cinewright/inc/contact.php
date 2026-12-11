<?php
/**
 * Contact form: the handler behind templates/contact.php.
 *
 * The form posts to admin-post.php (`cw_contact`). Nothing is stored except a 10-minute transient that
 * carries the visitor's text and errors back to the page (key in the URL, text never). Mail is the
 * only record of a message. A filled honeypot, a missing or forged signed time, or a submission under
 * two seconds redirects to `?sent=1` without sending. A bad or expired nonce (a cached page) does not:
 * the form comes back with the text and asks the visitor to send again.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const CW_CONTACT_TEMPLATE = 'templates/contact.php';

/**
 * Messages by code: result states and field errors.
 *
 * @return array<string,string>
 */
function cw_contact_messages(): array {
	return array(
		'invalid'          => __( 'Your message was not sent.', 'cinewright' ),
		'expired'          => __( 'This form has expired. Send your message again.', 'cinewright' ),
		'rate'             => __( 'Too many messages were sent from this connection. Try again later.', 'cinewright' ),
		'mail'             => __( 'Your message could not be sent.', 'cinewright' ),
		'name_required'    => __( 'Enter your name.', 'cinewright' ),
		'name_long'        => __( 'Use 100 characters or fewer for your name.', 'cinewright' ),
		'email_invalid'    => __( 'Enter a valid email address.', 'cinewright' ),
		'message_required' => __( 'Enter a message.', 'cinewright' ),
		'message_long'     => __( 'Use 5,000 characters or fewer for your message.', 'cinewright' ),
		'workshop_invalid' => __( 'Choose a workshop from the list, or leave it blank.', 'cinewright' ),
	);
}

/**
 * Seconds a visitor needs between loading the form and sending it. Filterable.
 */
function cw_contact_min_seconds(): int {
	return max( 0, (int) apply_filters( 'cw_contact_min_seconds', 2 ) );
}

/**
 * Signed time stamp for the hidden field: "<unix time>.<hash>".
 */
function cw_contact_ts(): string {
	$now = time();
	return $now . '.' . wp_hash( 'cw_contact_ts|' . $now );
}

/**
 * Seconds since a signed time stamp was made, or null when it is missing, forged or from the future.
 *
 * @param string $value Field value.
 */
function cw_contact_ts_age( string $value ): ?int {
	if ( ! preg_match( '/^(\d{9,11})\.([a-f0-9]{32})$/', $value, $m ) || ! hash_equals( wp_hash( 'cw_contact_ts|' . $m[1] ), $m[2] ) ) {
		return null;
	}
	$age = time() - (int) $m[1];
	return $age < 0 ? null : $age;
}

/**
 * Transient name for a counter: scope `send` or `fail`, per client (hash of the client id) or site-wide.
 * The client id is REMOTE_ADDR unless the `cw_contact_client_id` filter says otherwise (behind a proxy that
 * does not restore the visitor address, return the right one there). Forwarded headers are never trusted
 * by default, and the raw address is never stored: only a hash goes into the key.
 *
 * @param string $scope `send` or `fail`.
 * @param bool   $site  True for the site-wide counter.
 */
function cw_contact_counter_key( string $scope = 'send', bool $site = false ): string {
	if ( $site ) {
		return 'cw_rs_' . $scope;
	}
	$ip = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
	$id = (string) apply_filters( 'cw_contact_client_id', $ip );
	return 'cw_rl_' . substr( $scope, 0, 1 ) . substr( wp_hash( 'cw_contact_ip|' . $id ), 0, 22 );
}

/**
 * Transient name for the sender's send counter (kept for tests and tools).
 */
function cw_contact_rate_key(): string {
	return cw_contact_counter_key( 'send' );
}

/**
 * Counts one event against an hourly limit in a transient; false when the limit is already used.
 *
 * @param string $key   Transient name.
 * @param int    $limit Events per hour.
 */
function cw_contact_count( string $key, int $limit ): bool {
	$data = get_transient( $key );
	$now  = time();
	if ( ! is_array( $data ) || ! isset( $data['n'], $data['t'] ) || $now - (int) $data['t'] >= HOUR_IN_SECONDS ) {
		$data = array(
			'n' => 0,
			't' => $now,
		);
	}
	if ( (int) $data['n'] >= $limit ) {
		return false;
	}
	++$data['n'];
	set_transient( $key, $data, max( 1, HOUR_IN_SECONDS - ( $now - (int) $data['t'] ) ) );
	return true;
}

/**
 * Counts one send: at most 5 an hour per client and 60 an hour for the whole site.
 */
function cw_contact_rate_allow(): bool {
	return cw_contact_count( cw_contact_counter_key( 'send' ), 5 ) && cw_contact_count( cw_contact_counter_key( 'send', true ), 60 );
}

/**
 * Whether one more failure state may be stored: at most 20 an hour per client and 200 an hour for the whole site.
 */
function cw_contact_fail_allow(): bool {
	return cw_contact_count( cw_contact_counter_key( 'fail' ), 20 ) && cw_contact_count( cw_contact_counter_key( 'fail', true ), 200 );
}

/**
 * Titles of the upcoming workshops, the only values the Workshop field accepts besides empty.
 *
 * @return string[]
 */
function cw_contact_workshop_titles(): array {
	$titles = array();
	foreach ( cw_get_workshops( 'upcoming' ) as $post ) {
		$title = wp_specialchars_decode( sanitize_text_field( $post->post_title ), ENT_QUOTES );
		if ( '' !== $title ) {
			$titles[] = $title;
		}
	}
	return array_values( array_unique( $titles ) );
}

/**
 * Where the recipient comes from: the Customizer email, else the site admin email.
 */
function cw_contact_recipient(): string {
	$to = sanitize_email( (string) get_theme_mod( 'cw_contact_to', '' ) );
	return is_email( $to ) ? $to : sanitize_email( (string) get_option( 'admin_email' ) );
}

add_action( 'customize_register', 'cw_contact_customize_register', 20 );

/**
 * Adds the recipient control to the Call to action section.
 *
 * @param WP_Customize_Manager $wp_customize Customizer manager.
 */
function cw_contact_customize_register( WP_Customize_Manager $wp_customize ): void {
	$wp_customize->add_setting(
		'cw_contact_to',
		array(
			'default'           => '',
			'sanitize_callback' => 'sanitize_email',
			'transport'         => 'refresh',
		)
	);
	$wp_customize->add_control(
		'cw_contact_to',
		array(
			'section'     => 'cw_cta',
			'type'        => 'email',
			'label'       => __( 'Contact form recipient', 'cinewright' ),
			'description' => __( 'Messages from the contact form are sent to this address. Leave it empty to use the site admin email.', 'cinewright' ),
		)
	);
}

/**
 * Keeps the visitor's text and errors for the next page view, under a random key. Only the four values
 * and the error codes are kept, each cut to its limit (name 100, email 254, workshop 200, message 5,000
 * characters), so an anonymous request can store at most about 6 KB.
 *
 * @param array<string,mixed> $data Values, errors and the code.
 * @return string The key (16 hex characters).
 */
function cw_contact_store( array $data ): string {
	$limits = array(
		'name'     => 100,
		'email'    => 254,
		'workshop' => 200,
		'message'  => 5000,
	);
	$clean  = array(
		'code'   => isset( $data['code'] ) && is_string( $data['code'] ) ? substr( $data['code'], 0, 32 ) : '',
		'values' => array(),
		'errors' => array(),
	);
	foreach ( $limits as $field => $max ) {
		$value                     = isset( $data['values'][ $field ] ) && is_string( $data['values'][ $field ] ) ? $data['values'][ $field ] : '';
		$clean['values'][ $field ] = mb_substr( $value, 0, $max );
		if ( isset( $data['errors'][ $field ] ) && is_string( $data['errors'][ $field ] ) ) {
			$clean['errors'][ $field ] = substr( $data['errors'][ $field ], 0, 32 );
		}
	}
	$key = bin2hex( random_bytes( 8 ) );
	set_transient( 'cw_form_' . $key, $clean, 10 * MINUTE_IN_SECONDS );
	return $key;
}

/**
 * Reads and deletes a stored result. Null for a key that is malformed, unknown or used.
 *
 * @param mixed $key Key from the URL.
 * @return array<string,mixed>|null
 */
function cw_contact_take( $key ): ?array {
	if ( ! is_string( $key ) || ! preg_match( '/^[a-f0-9]{16}$/', $key ) ) {
		return null;
	}
	$data = get_transient( 'cw_form_' . $key );
	if ( false === $data ) {
		return null;
	}
	delete_transient( 'cw_form_' . $key );
	return is_array( $data ) ? $data : null;
}

/**
 * Whether the request carries any result parameter. Such views are not cached and not indexed.
 */
function cw_contact_is_result_request(): bool {
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- presence check only.
	return is_page_template( CW_CONTACT_TEMPLATE ) && ( isset( $_GET['sent'] ) || isset( $_GET['error'] ) || isset( $_GET['cw_form'] ) || isset( $_GET['cw_cap'] ) );
}

/**
 * What the page shows: view `form`, `sent` or `error`, with the kept values, field errors and code.
 * Computed once; reading a key deletes it.
 *
 * @return array{view:string,code:string,values:array<string,string>,errors:array<string,string>}
 */
function cw_contact_state(): array {
	static $state = null;
	if ( null !== $state ) {
		return $state;
	}
	$state = array(
		'view'   => 'form',
		'code'   => '',
		'values' => array(
			'name'     => '',
			'email'    => '',
			'workshop' => '',
			'message'  => '',
		),
		'errors' => array(),
	);
	// phpcs:disable WordPress.Security.NonceVerification.Recommended -- a read-only result view; the values were sanitised before they were stored.
	if ( isset( $_GET['sent'] ) && '1' === $_GET['sent'] ) {
		$state['view'] = 'sent';
		return $state;
	}
	$data = isset( $_GET['cw_form'] ) ? cw_contact_take( $_GET['cw_form'] ) : null;
	// phpcs:enable
	if ( $data && isset( $data['code'] ) && isset( cw_contact_messages()[ $data['code'] ] ) ) {
		$state['view'] = 'error';
		$state['code'] = (string) $data['code'];
		foreach ( array_keys( $state['values'] ) as $field ) {
			$state['values'][ $field ] = isset( $data['values'][ $field ] ) && is_string( $data['values'][ $field ] ) ? $data['values'][ $field ] : '';
		}
		$messages = cw_contact_messages();
		foreach ( (array) ( $data['errors'] ?? array() ) as $field => $code ) {
			if ( isset( $state['values'][ $field ] ) && isset( $messages[ $code ] ) ) {
				$state['errors'][ $field ] = (string) $code;
			}
		}
	}
	// Over the failure limits nothing was stored and the redirect carries cw_cap=<code>: show the generic error, never a silent plain form.
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- a read-only result view; only a fixed list of codes is used.
	if ( 'error' !== $state['view'] && isset( $_GET['cw_cap'] ) ) {
		$code          = is_string( $_GET['cw_cap'] ) ? sanitize_key( wp_unslash( $_GET['cw_cap'] ) ) : '';
		$state['view'] = 'error';
		$state['code'] = in_array( $code, array( 'expired', 'rate', 'mail' ), true ) ? $code : 'invalid';
	}
	return $state;
}

add_action( 'template_redirect', 'cw_contact_boot', 5 );

/**
 * Result views: no page caching, and the key is read here, before any output.
 */
function cw_contact_boot(): void {
	if ( cw_contact_is_result_request() ) {
		nocache_headers();
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- presence check only.
		if ( isset( $_GET['cw_form'] ) ) {
			header( 'Cache-Control: no-store, private' );
		}
		cw_contact_state();
	}
}

add_filter( 'wp_robots', 'cw_contact_robots', 20 );

/**
 * Result views are noindex. The canonical (from the permalink) never has the query string.
 *
 * @param array<string,string|bool> $robots Directives.
 * @return array<string,string|bool>
 */
function cw_contact_robots( array $robots ): array {
	if ( cw_contact_is_result_request() ) {
		return function_exists( 'wp_robots_no_robots' ) ? wp_robots_no_robots( $robots ) : array_merge( $robots, array( 'noindex' => true ) );
	}
	return $robots;
}

add_filter( 'cw_css_for_request', 'cw_contact_css' );

/**
 * The contact template needs the form styles.
 *
 * @param string[] $files CSS file names.
 * @return string[]
 */
function cw_contact_css( $files ): array {
	$files = (array) $files;
	if ( is_page_template( CW_CONTACT_TEMPLATE ) ) {
		$files[] = 'forms';
	}
	return $files;
}

/**
 * The page to send the visitor back to: the contact page named by the form (checked), else a
 * same-site referer without its query, else the home page.
 *
 * @param array<string,mixed> $in Unslashed POST data.
 */
function cw_contact_back_url( array $in ): string {
	$id = isset( $in['cw_page'] ) && is_scalar( $in['cw_page'] ) ? absint( $in['cw_page'] ) : 0;
	if ( $id > 0 && 'page' === get_post_type( $id ) && 'publish' === get_post_status( $id ) && CW_CONTACT_TEMPLATE === get_page_template_slug( $id ) && '' === (string) get_post_field( 'post_password', $id ) ) {
		return (string) get_permalink( $id );
	}
	$referer = wp_get_referer();
	if ( $referer ) {
		$referer = strtok( $referer, '?#' );
		if ( $referer ) {
			return $referer;
		}
	}
	return home_url( '/' );
}

/**
 * Redirects to the page with the given query and lands on the form. Never leaves the site.
 *
 * @param string               $back  Page URL.
 * @param array<string,string> $query Query arguments (plain values).
 */
function cw_contact_redirect( string $back, array $query ): void {
	wp_safe_redirect( add_query_arg( $query, $back ) . '#contact-form', 302, 'Cinewright' );
	exit;
}

/**
 * Sends the visitor back with an error, keeping what they typed.
 *
 * @param string               $back   Page URL.
 * @param string               $code   Error code.
 * @param array<string,string> $values Sanitised values.
 * @param array<string,string> $errors Field => code.
 */
function cw_contact_fail( string $back, string $code, array $values, array $errors = array() ): void {
	// Over the failure limits nothing is stored; the redirect carries the code only.
	if ( ! cw_contact_fail_allow() ) {
		cw_contact_redirect(
			$back,
			array(
				'error'  => $code,
				'cw_cap' => $code,
			)
		);
	}
	$key = cw_contact_store(
		array(
			'code'   => $code,
			'values' => $values,
			'errors' => $errors,
		)
	);
	cw_contact_redirect(
		$back,
		array(
			'cw_form' => $key,
			'error'   => $code,
		)
	);
}

/**
 * A display name safe for a mail header: no control characters and none of the characters that
 * end or change a header address (quotes, angle brackets, commas, colons, semicolons, at signs, brackets, backslashes).
 *
 * @param string $name Sanitised name.
 */
function cw_contact_header_name( string $name ): string {
	$name = (string) preg_replace( '/[\x00-\x1F\x7F<>"\',;:@\\\\()\[\]]+/u', ' ', $name );
	return trim( (string) preg_replace( '/\s+/u', ' ', $name ) );
}

/**
 * A plain-text message: invalid UTF-8 and control characters removed (new lines and tabs kept), line breaks
 * as `\n`, trimmed. Nothing else changes, so `<` stays literal. It is only ever printed escaped or mailed as text.
 *
 * @param string $text Unslashed text.
 */
function cw_contact_clean_message( string $text ): string {
	$text = (string) wp_check_invalid_utf8( $text, true );
	$text = str_replace( array( "\r\n", "\r" ), "\n", $text );
	return trim( (string) preg_replace( '/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $text ) );
}

add_action( 'admin_post_nopriv_cw_contact', 'cw_contact_handle' );
add_action( 'admin_post_cw_contact', 'cw_contact_handle' );

/**
 * Handles the form: honeypot, signed time, nonce, validation, rate limit, mail.
 */
function cw_contact_handle(): void {
	if ( ! isset( $_SERVER['REQUEST_METHOD'] ) || 'POST' !== $_SERVER['REQUEST_METHOD'] ) {
		wp_safe_redirect( home_url( '/' ), 302, 'Cinewright' );
		exit;
	}
	// phpcs:disable WordPress.Security.NonceVerification.Missing -- the honeypot and signed time come first by design; the nonce is verified below.
	$in   = wp_unslash( $_POST );
	$in   = is_array( $in ) ? $in : array();
	$back = cw_contact_back_url( $in );
	$get  = static function ( string $key ) use ( $in ): string {
		return isset( $in[ $key ] ) && is_string( $in[ $key ] ) ? $in[ $key ] : '';
	};
	// phpcs:enable

	// Bots: look like success, send nothing.
	if ( '' !== $get( 'cw_hp_check' ) ) {
		cw_contact_redirect( $back, array( 'sent' => '1' ) );
	}
	$age = cw_contact_ts_age( $get( 'cw_ts' ) );
	if ( null === $age || $age < cw_contact_min_seconds() ) {
		cw_contact_redirect( $back, array( 'sent' => '1' ) );
	}

	$name      = sanitize_text_field( $get( 'cw_name' ) );
	$email_in  = sanitize_text_field( $get( 'cw_email' ) );
	$email     = is_email( $email_in ) ? sanitize_email( $email_in ) : '';
	$workshop  = wp_specialchars_decode( sanitize_text_field( $get( 'cw_workshop' ) ), ENT_QUOTES );
	$message   = cw_contact_clean_message( $get( 'cw_message' ) );
	$values    = array(
		'name'     => $name,
		'email'    => '' !== $email ? $email : $email_in,
		'workshop' => $workshop,
		'message'  => $message,
	);

	// A page cached longer than the nonce lives (or a time stamp over 48 hours old): keep the text and ask to send again.
	if ( $age > 2 * DAY_IN_SECONDS || ! wp_verify_nonce( $get( 'cw_contact_nonce' ), 'cw_contact' ) ) {
		cw_contact_fail( $back, 'expired', $values );
	}

	$errors = array();
	if ( '' === $name ) {
		$errors['name'] = 'name_required';
	} elseif ( mb_strlen( $name ) > 100 ) {
		$errors['name'] = 'name_long';
	}
	if ( '' === $email ) {
		$errors['email'] = 'email_invalid';
	}
	if ( '' === trim( $message ) ) {
		$errors['message'] = 'message_required';
	} elseif ( mb_strlen( $message ) > 5000 ) {
		$errors['message'] = 'message_long';
	}
	if ( '' !== $workshop && ! in_array( $workshop, cw_contact_workshop_titles(), true ) ) {
		$errors['workshop'] = 'workshop_invalid';
		$values['workshop'] = '';
	}
	if ( $errors ) {
		cw_contact_fail( $back, 'invalid', $values, $errors );
	}

	if ( ! cw_contact_rate_allow() ) {
		cw_contact_fail( $back, 'rate', $values );
	}

	$header_name = cw_contact_header_name( $name );
	$headers     = array( 'Content-Type: text/plain; charset=UTF-8', 'Reply-To: ' . ( '' !== $header_name ? $header_name . ' <' . $email . '>' : $email ) );
	/* translators: %s: the sender's name. */
	$subject = sprintf( __( 'Website inquiry from %s', 'cinewright' ), $name );
	$lines   = array(
		'Name: ' . $name,
		'Email: ' . $email,
	);
	if ( '' !== $workshop ) {
		$lines[] = 'Workshop: ' . $workshop;
	}
	$lines[] = 'Page: ' . strtok( $back, '?#' );
	$body    = implode( "\n", $lines ) . "\n\n" . $message . "\n";

	if ( ! wp_mail( cw_contact_recipient(), $subject, $body, $headers ) ) {
		cw_contact_fail( $back, 'mail', $values );
	}
	cw_contact_redirect( $back, array( 'sent' => '1' ) );
}
