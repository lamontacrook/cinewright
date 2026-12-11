<?php
/**
 * Content importer: Appearance > Cinewright setup.
 *
 * Applies the block markup shipped in content/ (built by tools/build-content.mjs) to pages and
 * posts, and creates the home page testimonials as drafts. It runs against a real site's database,
 * so it is deliberately narrow:
 *
 * - Nonce first, then capability (manage_options), before anything else.
 * - A dry run lists what would happen per entry; only ticked entries are applied, and the plan is
 *   made again at apply time. Entries the manifest marks "ready" are ticked by default; entries marked
 *   "needs-review" are listed with their issues and can be ticked by choice; "skip" entries are listed
 *   as not carried over. Every safety check applies to all of them alike.
 * - Content comes only from content/<name>.html, named by the manifest and validated.
 * - An existing post keeps its status, author, date, slug, parent and menu order. Only content
 *   changes (plus a template, summary and past flag when they are missing).
 * - The previous content is kept as a revision, or in _cw_import_backup when revisions are off.
 * - Elementor data is never deleted and no plugin is deactivated.
 * - Workshop facts (dates, place, price, capacity) are never written.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// ---------------------------------------------------------------------------------------------
// Admin screen and request handlers
// ---------------------------------------------------------------------------------------------

add_action( 'admin_menu', 'cw_importer_menu' );
add_action( 'admin_post_cw_import', 'cw_importer_handle_import' );
add_action( 'admin_post_cw_import_testimonials', 'cw_importer_handle_testimonials' );

/**
 * Adds Appearance > Cinewright setup.
 */
function cw_importer_menu(): void {
	add_theme_page(
		__( 'Cinewright setup', 'cinewright' ),
		__( 'Cinewright setup', 'cinewright' ),
		'manage_options',
		'cw-setup',
		'cw_importer_menu_screen'
	);
}

/**
 * Menu callback for Appearance > Cinewright setup. It takes no arguments on purpose: some WordPress
 * versions pass the callback a value, which cw_importer_render_screen() would read as the manifest.
 */
function cw_importer_menu_screen(): void {
	cw_importer_render_screen();
}

/**
 * The theme's content directory with a trailing slash.
 */
function cw_importer_content_dir(): string {
	return trailingslashit( get_template_directory() ) . 'content/';
}

/**
 * Meta keys a manifest entry may carry. Workshop facts are not on this list and never will be.
 *
 * @return string[]
 */
function cw_importer_meta_keys(): array {
	return array( '_cw_summary', '_cw_status' );
}

/**
 * Shortcodes a content file may contain. None: the one captured Forminator form is never imported
 * automatically.
 *
 * @return string[]
 */
function cw_importer_allowed_shortcodes(): array {
	return array();
}

/**
 * Handles the "Import selected" form.
 */
function cw_importer_handle_import(): void {
	// The nonce and the capability are checked first thing inside cw_importer_request().
	cw_importer_finish( cw_importer_request( wp_unslash( $_POST ) ), 'cw_import_result_' ); // phpcs:ignore WordPress.Security.NonceVerification.Missing
}

/**
 * Handles the "Import testimonials" form.
 */
function cw_importer_handle_testimonials(): void {
	cw_importer_finish( cw_importer_testimonials_request( wp_unslash( $_POST ) ), 'cw_import_result_' ); // phpcs:ignore WordPress.Security.NonceVerification.Missing
}

/**
 * Stores the result for the next screen load and redirects. A failed nonce or capability stops with 403.
 *
 * @param array<string, mixed> $result Result of cw_importer_request() or cw_importer_testimonials_request().
 * @param string               $prefix Transient prefix.
 */
function cw_importer_finish( array $result, string $prefix ): void {
	if ( empty( $result['ok'] ) && in_array( $result['error'] ?? '', array( 'nonce', 'capability' ), true ) ) {
		wp_die( esc_html( (string) $result['message'] ), esc_html__( 'Not allowed', 'cinewright' ), array( 'response' => 403 ) );
	}
	set_transient( $prefix . get_current_user_id(), $result, 5 * MINUTE_IN_SECONDS );
	wp_safe_redirect( add_query_arg( array( 'page' => 'cw-setup', 'cw_done' => '1' ), admin_url( 'themes.php' ) ) );
	exit;
}

// ---------------------------------------------------------------------------------------------
// Manifest, content files, safety checks
// ---------------------------------------------------------------------------------------------

/**
 * Reads and validates content/manifest.json.
 *
 * @return array<int, array<string, mixed>>|WP_Error
 */
function cw_importer_load_manifest() {
	$path = cw_importer_content_dir() . 'manifest.json';
	if ( ! is_file( $path ) || ! is_readable( $path ) || filesize( $path ) > 1048576 ) {
		return new WP_Error( 'cw_manifest', __( 'The manifest file is missing or too large.', 'cinewright' ) );
	}
	$data = json_decode( (string) file_get_contents( $path ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
	if ( null === $data && JSON_ERROR_NONE !== json_last_error() ) {
		return new WP_Error( 'cw_manifest', __( 'The manifest file is not valid JSON.', 'cinewright' ) );
	}
	return cw_importer_validate_manifest( $data );
}

/**
 * Validates manifest data: a list of entries with exact keys, types and enum values. The whole
 * manifest is refused on the first problem.
 *
 * @param mixed $data Decoded manifest.
 * @return array<int, array<string, mixed>>|WP_Error
 */
function cw_importer_validate_manifest( $data ) {
	if ( ! is_array( $data ) || ! wp_is_numeric_array( $data ) ) {
		return new WP_Error( 'cw_manifest', __( 'The manifest is not a list of entries.', 'cinewright' ) );
	}
	$keys  = array( 'slug', 'title', 'post_type', 'template', 'file', 'meta', 'status', 'issues' );
	$seen  = array();
	$clean = array();
	foreach ( $data as $i => $e ) {
		$label = sprintf( /* translators: %d: entry number. */ __( 'Manifest entry %d', 'cinewright' ), $i + 1 );
		$fail  = static function ( string $what ) use ( $label ): WP_Error {
			/* translators: 1: entry label, 2: what is wrong. */
			return new WP_Error( 'cw_manifest', sprintf( __( '%1$s: %2$s', 'cinewright' ), $label, $what ) );
		};
		if ( ! is_array( $e ) || array_diff( array_keys( $e ), $keys ) || array_diff( $keys, array_keys( $e ) ) ) {
			return $fail( __( 'the entry does not have exactly the expected keys.', 'cinewright' ) );
		}
		if ( ! is_string( $e['slug'] ) || ! preg_match( '/^[a-z0-9-]{1,200}$/', $e['slug'] ) ) {
			return $fail( __( 'slug is not valid.', 'cinewright' ) );
		}
		if ( isset( $seen[ $e['slug'] ] ) ) {
			return $fail( __( 'slug appears twice.', 'cinewright' ) );
		}
		$seen[ $e['slug'] ] = true;
		if ( ! is_string( $e['title'] ) || '' === trim( $e['title'] ) || strlen( $e['title'] ) > 200 ) {
			return $fail( __( 'title must be a non-empty string.', 'cinewright' ) );
		}
		if ( ! in_array( $e['post_type'], array( 'page', 'post' ), true ) ) {
			return $fail( __( 'post_type must be page or post.', 'cinewright' ) );
		}
		if ( ! is_string( $e['template'] ) || ( '' !== $e['template'] && 'default' !== $e['template'] && ! preg_match( '#^templates/[a-z0-9-]+\.php$#', $e['template'] ) ) ) {
			return $fail( __( 'template is not valid.', 'cinewright' ) );
		}
		if ( ! in_array( $e['status'], array( 'ready', 'needs-review', 'skip' ), true ) ) {
			return $fail( __( 'status must be ready, needs-review or skip.', 'cinewright' ) );
		}
		if ( null !== $e['file'] && ( ! is_string( $e['file'] ) || ! preg_match( '/^[a-z0-9-]+\.html$/', $e['file'] ) ) ) {
			return $fail( __( 'file name is not valid.', 'cinewright' ) );
		}
		if ( null === $e['file'] && 'skip' !== $e['status'] ) {
			return $fail( __( 'file is required unless status is skip.', 'cinewright' ) );
		}
		if ( ! is_array( $e['meta'] ) ) {
			return $fail( __( 'meta must be an object.', 'cinewright' ) );
		}
		foreach ( $e['meta'] as $k => $v ) {
			if ( ! in_array( $k, cw_importer_meta_keys(), true ) ) {
				/* translators: %s: meta key. */
				return $fail( sprintf( __( 'meta key %s is not allowed.', 'cinewright' ), (string) $k ) );
			}
			if ( '_cw_status' === $k && ! in_array( $v, array( 'upcoming', 'past' ), true ) ) {
				return $fail( __( 'meta _cw_status must be upcoming or past.', 'cinewright' ) );
			}
			if ( '_cw_summary' === $k && ( ! is_string( $v ) || '' === trim( $v ) || strlen( $v ) > 400 || sanitize_text_field( $v ) !== $v ) ) {
				return $fail( __( 'meta _cw_summary must be plain text.', 'cinewright' ) );
			}
		}
		if ( ! wp_is_numeric_array( $e['issues'] ) || array_filter( $e['issues'], static function ( $x ) { return ! is_string( $x ); } ) ) {
			return $fail( __( 'issues must be a list of strings.', 'cinewright' ) );
		}
		$clean[] = $e;
	}
	return $clean;
}

/**
 * Reads one content file from the theme's own content/ directory.
 *
 * @param string $file File name from the manifest (lowercase letters, digits, hyphens, .html).
 * @return string|WP_Error
 */
function cw_importer_read_file( string $file ) {
	if ( ! preg_match( '/^[a-z0-9-]+\.html$/', $file ) ) {
		return new WP_Error( 'cw_file', __( 'The content file name is not valid.', 'cinewright' ) );
	}
	$dir  = realpath( cw_importer_content_dir() );
	$path = realpath( cw_importer_content_dir() . $file );
	if ( false === $dir || false === $path || 0 !== strpos( $path, $dir . DIRECTORY_SEPARATOR ) || ! is_file( $path ) ) {
		return new WP_Error( 'cw_file', __( 'The content file was not found.', 'cinewright' ) );
	}
	if ( filesize( $path ) > 400000 ) {
		return new WP_Error( 'cw_file', __( 'The content file is too large.', 'cinewright' ) );
	}
	$content = (string) file_get_contents( $path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
	if ( wp_check_invalid_utf8( $content ) !== $content ) {
		return new WP_Error( 'cw_file', __( 'The content file is not valid UTF-8.', 'cinewright' ) );
	}
	return $content;
}

/**
 * Normalises markup so two renderings of the same tags compare equal: whitespace collapsed, void
 * tags written alike, attributes sorted.
 *
 * @param string $markup Markup.
 */
function cw_importer_normalise( string $markup ): string {
	$markup = str_replace( "\r\n", "\n", $markup );
	// wp_kses reorders attributes and rewrites void tags, so compare each tag by name and sorted attributes.
	$markup = (string) preg_replace_callback(
		'#<(/?)([a-z][a-z0-9]*)((?:\s+[^<>]*?)?)\s*/?>#i',
		static function ( array $m ) {
			$attrs = array();
			if ( preg_match_all( '/([a-z][a-z0-9:_-]*)(?:\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s"\'>]+)))?/i', $m[3], $found, PREG_SET_ORDER ) ) {
				foreach ( $found as $f ) {
					// Entities in values are decoded: kses writes ' and & its own way.
					$val                          = html_entity_decode( ( $f[2] ?? '' ) . ( $f[3] ?? '' ) . ( $f[4] ?? '' ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
					$attrs[ strtolower( $f[1] ) ] = strtolower( $f[1] ) . '="' . $val . '"';
				}
			}
			ksort( $attrs );
			return '<' . $m[1] . strtolower( $m[2] ) . ( $attrs ? ' ' . implode( ' ', $attrs ) : '' ) . '>';
		},
		$markup
	);
	return trim( (string) preg_replace( '/\s+/', ' ', $markup ) );
}

/**
 * Checks a content file. Returns '' when it is safe to import, or the reason it is refused.
 *
 * @param string $content File content.
 */
function cw_importer_check_content( string $content ): string {
	if ( preg_match( '/\[\s*\/?\s*elementor/i', $content ) ) {
		return __( 'Contains an Elementor shortcode.', 'cinewright' );
	}
	if ( preg_match( '/<\s*script\b/i', $content ) ) {
		return __( 'Contains a script tag.', 'cinewright' );
	}
	if ( preg_match( '/<\s*iframe\b/i', $content ) ) {
		return __( 'Contains an iframe.', 'cinewright' );
	}
	if ( preg_match( '/<\s*style\b/i', $content ) ) {
		return __( 'Contains a style tag.', 'cinewright' );
	}
	// Elements and attributes that are refused whatever kses would say.
	if ( preg_match( '/<\s*(svg|object|embed|form|input|textarea|select|button|link|meta|base|frame|frameset|applet)\b/i', $content, $m ) ) {
		/* translators: %s: HTML tag name. */
		return sprintf( __( 'Contains a %s element, which is not allowed.', 'cinewright' ), strtolower( $m[1] ) );
	}
	if ( preg_match( '/\bsrcdoc\s*=/i', $content ) ) {
		return __( 'Contains a srcdoc attribute, which is not allowed.', 'cinewright' );
	}
	if ( preg_match( '/<!--\s*wp:html\b/i', $content ) ) {
		return __( 'Contains a Custom HTML block, which is not allowed.', 'cinewright' );
	}
	if ( preg_match( '/<[^>]*\son[a-z]+\s*=/i', $content ) ) {
		return __( 'Contains an inline event handler attribute.', 'cinewright' );
	}
	if ( preg_match( '/(?:javascript|vbscript)\s*:/i', $content ) ) {
		return __( 'Contains a javascript: URL.', 'cinewright' );
	}
	// Shortcodes: scan the raw content. Only block delimiter comments are removed first, so a
	// shortcode inside an ordinary comment is still found. The allow-list is removed, then any
	// bracket tag left ([tag], [tag attr], [tag=value], [tag/], [/tag]) is refused.
	$bare = (string) preg_replace( '/<!--\s*\/?wp:[a-z0-9_-]+(?:\/[a-z0-9_-]+)?(?:\s+\{[^\n]*?\})?\s*\/?-->/', '', $content );
	foreach ( cw_importer_allowed_shortcodes() as $tag ) {
		$bare = (string) preg_replace( '/\[\/?' . preg_quote( $tag, '/' ) . '(?=[\s\/\]=])[^\]]*\]/i', '', $bare );
	}
	if ( preg_match( '/\[\/?[A-Za-z0-9_-]+(?=[\s\/\]=])[^\]]*\]/', $bare ) ) {
		return __( 'Contains a shortcode that is not allowed.', 'cinewright' );
	}
	// Anything wp_kses_post would remove or rewrite means the file is not plain post markup.
	if ( cw_importer_normalise( wp_kses_post( $content ) ) !== cw_importer_normalise( $content ) ) {
		return __( 'Contains markup that is not in the allowed set (a tag or attribute would be changed).', 'cinewright' );
	}
	return '';
}

// ---------------------------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------------------------

/**
 * Finds the attachment for an uploads URL. Tries the URL, then without the size suffix (-123x456),
 * without an editor suffix (-e1664381245796), and with -scaled.
 *
 * @param string $url Uploads URL on this site.
 * @return int Attachment id, or 0.
 */
function cw_importer_attachment_id( string $url ): int {
	$no_size = (string) preg_replace( '/-\d+x\d+(\.[a-z0-9]+)$/i', '$1', $url );
	$tries   = array(
		$url,
		$no_size,
		(string) preg_replace( '/-e\d{10,}(\.[a-z0-9]+)$/i', '$1', $no_size ),
		(string) preg_replace( '/-scaled(\.[a-z0-9]+)$/i', '$1', $no_size ),
		(string) preg_replace( '/(\.[a-z0-9]+)$/i', '-scaled$1', (string) preg_replace( '/-e\d{10,}(\.[a-z0-9]+)$/i', '$1', $no_size ) ),
	);
	foreach ( array_unique( $tries ) as $try ) {
		$id = (int) attachment_url_to_postid( $try );
		if ( $id ) {
			return $id;
		}
	}
	return 0;
}

/**
 * Points uploads URLs at this site and maps image blocks to Media Library attachments.
 *
 * @param string $content Block markup from a content file.
 * @return array{content: string, mapped: int, unmapped: string[]}
 */
function cw_importer_prepare_content( string $content ): array {
	$base     = untrailingslashit( (string) wp_get_upload_dir()['baseurl'] );
	$content  = (string) preg_replace_callback(
		'#https?://(?:www\.)?cinewright\.com/wp-content/uploads/#i',
		static function () use ( $base ) {
			return $base . '/';
		},
		$content
	);
	$mapped   = 0;
	$unmapped = array();
	$content  = (string) preg_replace_callback(
		'#<!-- wp:image(?: (\{[^\n]*?\}))? -->(.*?)<!-- /wp:image -->#s',
		static function ( array $m ) use ( &$mapped, &$unmapped, $base ) {
			if ( ! preg_match( '#<img\b[^>]*\ssrc="([^"]*)"#i', $m[2], $s ) ) {
				return $m[0];
			}
			$src = html_entity_decode( $s[1], ENT_QUOTES );
			$id  = 0 === strpos( $src, $base . '/' ) ? cw_importer_attachment_id( $src ) : 0;
			if ( ! $id ) {
				$unmapped[] = $src;
				return $m[0];
			}
			++$mapped;
			$attrs = ! empty( $m[1] ) ? json_decode( $m[1], true ) : array();
			$attrs = array( 'id' => $id ) + ( is_array( $attrs ) ? $attrs : array() );
			$inner = (string) preg_replace_callback(
				'#<img\b[^>]*?(/?)>#i',
				static function ( array $i ) use ( $id ) {
					$tag = $i[0];
					if ( preg_match( '/\sclass="/i', $tag ) ) {
						return preg_replace( '/\sclass="([^"]*)"/i', ' class="$1 wp-image-' . $id . '"', $tag, 1 );
					}
					return preg_replace( '#\s*/?>$#', ' class="wp-image-' . $id . '"' . $i[1] . '>', $tag, 1 );
				},
				$m[2],
				1
			);
			return '<!-- wp:image ' . serialize_block_attributes( $attrs ) . ' -->' . $inner . '<!-- /wp:image -->';
		},
		$content
	);
	return array(
		'content'  => $content,
		'mapped'   => $mapped,
		'unmapped' => array_values( array_unique( $unmapped ) ),
	);
}

// ---------------------------------------------------------------------------------------------
// Plan (dry run)
// ---------------------------------------------------------------------------------------------

/**
 * Finds the existing post for a slug and type among published, scheduled, draft, private and
 * pending posts. Trashed posts never match.
 *
 * @param string $slug Post name.
 * @param string $type page or post.
 * @return array{post: WP_Post|null, count: int, candidates: WP_Post[]}
 */
function cw_importer_find_post( string $slug, string $type ): array {
	$posts = get_posts(
		array(
			'name'             => $slug,
			'post_type'        => $type,
			'post_status'      => array( 'publish', 'future', 'draft', 'private', 'pending' ),
			'posts_per_page'   => 5,
			'orderby'          => 'ID',
			'order'            => 'ASC',
			'no_found_rows'    => true,
			'suppress_filters' => true,
		)
	);
	return array(
		'post'       => 1 === count( $posts ) ? $posts[0] : null,
		'count'      => count( $posts ),
		'candidates' => $posts,
	);
}

/**
 * Describes a post's parent for the dry run: "Title (/path/)" or "none".
 *
 * @param WP_Post $post Post.
 */
function cw_importer_parent_label( WP_Post $post ): string {
	if ( ! $post->post_parent ) {
		return __( 'no parent', 'cinewright' );
	}
	$parent = get_post( (int) $post->post_parent );
	return $parent
		/* translators: 1: parent title, 2: parent path. */
		? sprintf( __( 'parent %1$s (/%2$s/)', 'cinewright' ), $parent->post_title, $parent->post_name )
		/* translators: %d: parent post id. */
		: sprintf( __( 'parent post %d', 'cinewright' ), $post->post_parent );
}

/**
 * Whether a page template is available in the active theme.
 *
 * @param string $template Template file, e.g. templates/workshop.php.
 */
function cw_importer_template_available( string $template ): bool {
	return array_key_exists( $template, wp_get_theme()->get_page_templates( null, 'page' ) );
}

/**
 * Plans one manifest entry. Writes nothing.
 *
 * @param array<string, mixed> $e      Validated manifest entry.
 * @param callable             $reader Takes a file name, returns its content or a WP_Error.
 * @return array<string, mixed>
 */
function cw_importer_plan_entry( array $e, callable $reader ): array {
	$row = array(
		'slug'         => $e['slug'],
		'title'        => $e['title'],
		'post_type'    => $e['post_type'],
		'status'       => $e['status'],
		'action'       => 'skip',
		'reason'       => '',
		'selectable'   => false,
		'post_id'      => 0,
		'post_status'  => '',
		'elementor'    => false,
		'images'       => array( 'mapped' => 0, 'unmapped' => array() ),
		'changes'      => array(),
		'content'      => '',
		'content_diff' => false,
		'meta'         => array(),
		'template'     => '',
		'notes'        => array(),
		'parent'       => '',
		'needs_review' => 'needs-review' === $e['status'],
		'issues'       => array_values( $e['issues'] ),
	);
	$issues = implode( '; ', $e['issues'] );
	if ( 'skip' === $e['status'] ) {
		/* translators: %s: reason. */
		$row['reason'] = sprintf( __( 'Not carried over: %s', 'cinewright' ), $issues );
		return $row;
	}

	$content = call_user_func( $reader, (string) $e['file'] );
	if ( is_wp_error( $content ) ) {
		/* translators: %s: error. */
		$row['reason'] = sprintf( __( 'Content file problem: %s', 'cinewright' ), $content->get_error_message() );
		return $row;
	}
	$content = trim( (string) $content );
	$refused = cw_importer_check_content( $content );
	if ( '' !== $refused ) {
		/* translators: %s: reason. */
		$row['reason'] = sprintf( __( 'Refused: %s', 'cinewright' ), $refused );
		if ( $row['needs_review'] ) {
			$row['reason'] .= ' ' . __( 'This page is left for you to do by hand.', 'cinewright' );
		}
		return $row;
	}

	$found = cw_importer_find_post( (string) $e['slug'], (string) $e['post_type'] );
	if ( $found['count'] > 1 ) {
		$labels = array();
		foreach ( $found['candidates'] as $c ) {
			/* translators: 1: post id, 2: status, 3: parent description. */
			$labels[] = sprintf( __( '#%1$d (%2$s, %3$s)', 'cinewright' ), $c->ID, $c->post_status, cw_importer_parent_label( $c ) );
		}
		/* translators: %s: list of matching posts. */
		$row['reason'] = sprintf( __( 'More than one page or post has this slug, so nothing is changed: %s.', 'cinewright' ), implode( ', ', $labels ) );
		return $row;
	}
	if ( $found['post'] && $found['post']->post_parent ) {
		$row['post_id']     = (int) $found['post']->ID;
		$row['post_status'] = $found['post']->post_status;
		$row['parent']      = cw_importer_parent_label( $found['post'] );
		/* translators: %s: parent description. */
		$row['reason']      = sprintf( __( 'The existing page has a parent (%s), so the match is not certain and nothing is changed.', 'cinewright' ), $row['parent'] );
		return $row;
	}
	$prepared             = cw_importer_prepare_content( $content );
	$row['content']       = $prepared['content'];
	$row['images']        = array( 'mapped' => $prepared['mapped'], 'unmapped' => $prepared['unmapped'] );
	$row['template']      = (string) $e['template'];
	$row['meta']          = (array) $e['meta'];
	$post                 = $found['post'];

	if ( ! $post ) {
		$row['action']     = 'create';
		$row['selectable'] = true;
		return $row;
	}

	$row['post_id']     = (int) $post->ID;
	$row['post_status'] = $post->post_status;
	$row['elementor']   = '' !== (string) get_post_meta( $post->ID, '_elementor_edit_mode', true );
	$row['content_diff'] = cw_importer_normalise( $post->post_content ) !== cw_importer_normalise( $row['content'] );

	// Template, summary and past flag: template when it differs, the others only when empty.
	if ( 'page' === $e['post_type'] ) {
		$tpl = (string) $e['template'];
		if ( '' !== $tpl ) {
			$current = (string) get_post_meta( $post->ID, '_wp_page_template', true );
			if ( ( '' === $current ? 'default' : $current ) !== $tpl ) {
				if ( 'default' === $tpl || cw_importer_template_available( $tpl ) ) {
					$row['changes'][] = 'template';
				} else {
					$row['notes'][] = __( 'The page template is not available in the active theme, so it is not set.', 'cinewright' );
				}
			}
		}
		foreach ( (array) $e['meta'] as $key => $value ) {
			if ( cw_importer_meta_empty( (int) $post->ID, (string) $key ) ) {
				$row['changes'][] = $key;
			}
		}
	}

	if ( $row['content_diff'] || $row['changes'] ) {
		$row['action']     = 'update';
		$row['selectable'] = true;
	} else {
		$row['action']     = 'unchanged';
	}
	return $row;
}

/**
 * Plans every manifest entry. Writes nothing.
 *
 * @param mixed         $manifest Manifest data, or null to load content/manifest.json.
 * @param callable|null $reader   Takes a file name, returns its content or a WP_Error. Default: the theme's files.
 * @return array<int, array<string, mixed>>|WP_Error
 */
function cw_importer_plan( $manifest = null, ?callable $reader = null ) {
	$manifest = null === $manifest ? cw_importer_load_manifest() : cw_importer_validate_manifest( $manifest );
	if ( is_wp_error( $manifest ) ) {
		return $manifest;
	}
	$reader = $reader ?? 'cw_importer_read_file';
	$rows   = array();
	foreach ( $manifest as $e ) {
		$rows[] = cw_importer_plan_entry( $e, $reader );
	}
	return $rows;
}

// ---------------------------------------------------------------------------------------------
// Apply
// ---------------------------------------------------------------------------------------------

/**
 * Whether a custom field has no value of its own. Registered defaults (_cw_status defaults to
 * upcoming) do not count as a value.
 *
 * @param int    $id  Post id.
 * @param string $key Meta key.
 */
function cw_importer_meta_empty( int $id, string $key ): bool {
	return ! metadata_exists( 'post', $id, $key ) || '' === (string) get_metadata_raw( 'post', $id, $key, true );
}

/**
 * Applies the template and the allowed meta to a page. An existing page template that is replaced
 * is kept, once, in _cw_import_prev_template.
 *
 * @param int                  $id    Post id.
 * @param array<string, mixed> $row   Plan row.
 * @return string[] Notes for the result message.
 */
function cw_importer_apply_meta( int $id, array $row ): array {
	$notes = array();
	if ( 'page' !== $row['post_type'] ) {
		return $notes;
	}
	if ( in_array( 'template', $row['changes'], true ) || 'create' === $row['action'] ) {
		$tpl = (string) $row['template'];
		if ( '' !== $tpl && ( 'default' === $tpl || cw_importer_template_available( $tpl ) ) ) {
			$previous = (string) get_post_meta( $id, '_wp_page_template', true );
			if ( '' !== $previous && $previous !== $tpl ) {
				add_post_meta( $id, '_cw_import_prev_template', wp_slash( $previous ), true );
				/* translators: 1: previous template, 2: new template. */
				$notes[] = sprintf( __( 'The page template was changed from %1$s to %2$s; the old value is kept in the custom field _cw_import_prev_template.', 'cinewright' ), $previous, $tpl );
			}
			update_post_meta( $id, '_wp_page_template', $tpl );
		}
	}
	foreach ( (array) $row['meta'] as $key => $value ) {
		if ( ! in_array( $key, cw_importer_meta_keys(), true ) ) {
			continue;
		}
		if ( cw_importer_meta_empty( $id, (string) $key ) ) {
			update_post_meta( $id, $key, wp_slash( $value ) );
		}
	}
	return $notes;
}

/**
 * Whether any _cw_import_backup* custom field of the post holds exactly this content.
 *
 * @param int    $id      Post id.
 * @param string $content Content.
 */
function cw_importer_backup_exists( int $id, string $content ): bool {
	foreach ( get_post_meta( $id ) as $key => $values ) {
		if ( 0 === strpos( (string) $key, '_cw_import_backup' ) ) {
			foreach ( (array) $values as $value ) {
				if ( (string) maybe_unserialize( $value ) === $content ) {
					return true;
				}
			}
		}
	}
	return false;
}

/**
 * Stores the previous content in a custom field without overwriting anything: _cw_import_backup
 * when it is free, else a key for this run (_cw_import_backup_<UTC time>).
 *
 * @param int    $id      Post id.
 * @param string $content Previous content.
 * @return string The key that holds the content now, or '' when nothing could be stored.
 */
function cw_importer_store_backup( int $id, string $content ): string {
	$suffix = (string) apply_filters( 'cw_importer_backup_suffix', gmdate( 'YmdHis' ), $id );
	foreach ( array( '_cw_import_backup', '_cw_import_backup_' . preg_replace( '/[^A-Za-z0-9]/', '', $suffix ) ) as $key ) {
		if ( metadata_exists( 'post', $id, $key ) ) {
			if ( (string) get_metadata_raw( 'post', $id, $key, true ) === $content ) {
				return $key;
			}
			continue;
		}
		add_post_meta( $id, $key, wp_slash( $content ), true );
		if ( metadata_exists( 'post', $id, $key ) && (string) get_metadata_raw( 'post', $id, $key, true ) === $content ) {
			return $key;
		}
	}
	return '';
}

/**
 * Applies one plan row that is selectable.
 *
 * @param array<string, mixed> $row Plan row (create or update).
 * @return array<string, mixed> Result row.
 */
function cw_importer_apply( array $row ): array {
	$result = array(
		'slug'    => $row['slug'],
		'title'   => $row['title'],
		'outcome' => 'skipped',
		'message' => '',
		'post_id' => (int) $row['post_id'],
		'images'  => $row['images'],
	);
	$notes = array();

	if ( 'create' === $row['action'] ) {
		$id = wp_insert_post(
			wp_slash(
				array(
					'post_type'    => $row['post_type'],
					'post_status'  => 'draft',
					'post_name'    => $row['slug'],
					'post_title'   => $row['title'],
					'post_content' => $row['content'],
				)
			),
			true
		);
		if ( is_wp_error( $id ) || ! $id ) {
			$result['message'] = is_wp_error( $id ) ? $id->get_error_message() : __( 'The draft could not be created.', 'cinewright' );
			return $result;
		}
		cw_importer_apply_meta( (int) $id, $row );
		$result['outcome'] = 'created';
		$result['post_id'] = (int) $id;
		$notes[]           = __( 'Created as a draft. It is not published.', 'cinewright' );
	} else {
		$id   = (int) $row['post_id'];
		$post = get_post( $id );
		if ( ! $post ) {
			$result['message'] = __( 'The page no longer exists.', 'cinewright' );
			return $result;
		}
		if ( $row['content_diff'] ) {
			$old       = (string) $post->post_content;
			$has_old   = '' !== trim( $old );
			$revisions = post_type_supports( $post->post_type, 'revisions' ) && 0 !== wp_revisions_to_keep( $post );
			$where     = '';
			// 1. A recoverable copy before anything is written: a revision, else a custom field.
			if ( $has_old && $revisions ) {
				if ( ! cw_importer_has_revision( $id, $old ) ) {
					wp_save_post_revision( $id ); // core stores the new content on update; keep the current one first
				}
				if ( cw_importer_has_revision( $id, $old ) ) {
					$where = 'revision';
				}
			}
			if ( $has_old && '' === $where ) {
				$where = cw_importer_store_backup( $id, $old );
				if ( '' === $where ) {
					$result['message'] = __( 'Skipped: the previous content could not be kept as a revision or in a custom field, so nothing was changed.', 'cinewright' );
					return $result;
				}
			}
			// Only the ID and the content: status, author, date, slug, parent and menu order are not touched.
			// wp_update_post() carries the page's current template and refuses one this theme does not list
			// (an Elementor template, for instance). Accept it for this call only; it is not changed here.
			$current_tpl = (string) get_post_meta( $id, '_wp_page_template', true );
			$keep_tpl    = static function ( $templates ) use ( $current_tpl ) {
				if ( '' !== $current_tpl && 'default' !== $current_tpl ) {
					$templates[ $current_tpl ] = $current_tpl;
				}
				return $templates;
			};
			add_filter( 'theme_page_templates', $keep_tpl );
			$update = wp_update_post( wp_slash( array( 'ID' => $id, 'post_content' => $row['content'] ) ), true );
			remove_filter( 'theme_page_templates', $keep_tpl );
			if ( is_wp_error( $update ) || ! $update ) {
				$result['message'] = is_wp_error( $update ) ? $update->get_error_message() : __( 'The content could not be saved.', 'cinewright' );
				return $result;
			}
			$result['outcome'] = 'updated';
			// 2. Check again: a revisions limit may have pruned the revision that held the old content.
			if ( $has_old && ! cw_importer_has_revision( $id, $old ) && ! cw_importer_backup_exists( $id, $old ) ) {
				$where = cw_importer_store_backup( $id, $old );
			}
			if ( ! $has_old ) {
				$notes[] = __( 'Updated. The page had no content before.', 'cinewright' );
			} elseif ( cw_importer_has_revision( $id, $old ) ) {
				$notes[] = __( 'Updated. The previous content is kept as a revision.', 'cinewright' );
			} elseif ( cw_importer_backup_exists( $id, $old ) ) {
				/* translators: %s: custom field name. */
				$notes[] = sprintf( __( 'Updated. Revisions are off or limited, so the previous content is saved in the custom field %s.', 'cinewright' ), '' !== $where && 'revision' !== $where ? $where : '_cw_import_backup' );
			} else {
				$notes[] = __( 'Updated, but the previous content could not be confirmed as saved anywhere. Check the page history.', 'cinewright' );
			}
		} else {
			$notes[]           = __( 'The content already matches; only the template or meta was set.', 'cinewright' );
			$result['outcome'] = 'updated';
		}
		$notes = array_merge( $notes, cw_importer_apply_meta( $id, $row ) );
	}

	if ( $row['images']['unmapped'] ) {
		/* translators: %d: number of images. */
		$notes[] = sprintf( _n( '%d image is not in the Media Library and keeps its URL.', '%d images are not in the Media Library and keep their URLs.', count( $row['images']['unmapped'] ), 'cinewright' ), count( $row['images']['unmapped'] ) );
	}
	if ( ! empty( $row['needs_review'] ) ) {
		/* translators: %s: list of issues. */
		$notes[] = sprintf( __( 'This page was marked for review. Check it before you publish: %s.', 'cinewright' ), implode( '; ', (array) $row['issues'] ) );
	}
	if ( $row['elementor'] ) {
		$notes[] = __( 'Elementor must be deactivated for the new content to show on this page. The Elementor data was left in place.', 'cinewright' );
	}
	$result['message'] = implode( ' ', $notes );
	return $result;
}

/**
 * Whether a revision of a post already holds exactly this content.
 *
 * @param int    $id      Post id.
 * @param string $content Content.
 */
function cw_importer_has_revision( int $id, string $content ): bool {
	foreach ( wp_get_post_revisions( $id ) as $revision ) {
		if ( (string) $revision->post_content === $content ) {
			return true;
		}
	}
	return false;
}

/**
 * Handles an import request: nonce, then capability, then a fresh plan, then the ticked entries.
 *
 * @param array<string, mixed> $request  Request data (the unslashed $_POST): _wpnonce and cw_entries[].
 * @param mixed                $manifest Manifest data, or null to load content/manifest.json.
 * @param callable|null        $reader   File reader, or null for the theme's files.
 * @return array<string, mixed> ok, error (nonce, capability, manifest), message, results.
 */
function cw_importer_request( array $request, $manifest = null, ?callable $reader = null ): array {
	$nonce = isset( $request['_wpnonce'] ) && is_string( $request['_wpnonce'] ) ? $request['_wpnonce'] : '';
	if ( '' === $nonce || ! wp_verify_nonce( $nonce, 'cw_import' ) ) {
		return array( 'ok' => false, 'error' => 'nonce', 'message' => __( 'The link has expired. Go back and try again.', 'cinewright' ), 'results' => array() );
	}
	if ( ! current_user_can( 'manage_options' ) ) {
		return array( 'ok' => false, 'error' => 'capability', 'message' => __( 'You do not have permission to import content.', 'cinewright' ), 'results' => array() );
	}
	$plan = cw_importer_plan( $manifest, $reader );
	if ( is_wp_error( $plan ) ) {
		return array( 'ok' => false, 'error' => 'manifest', 'message' => $plan->get_error_message(), 'results' => array() );
	}
	$by = array();
	foreach ( $plan as $row ) {
		$by[ $row['slug'] ] = $row;
	}
	$selected = array();
	foreach ( (array) ( $request['cw_entries'] ?? array() ) as $slug ) {
		if ( is_string( $slug ) && ! in_array( $slug, $selected, true ) ) {
			$selected[] = $slug;
		}
	}
	$results = array();
	foreach ( $selected as $slug ) {
		if ( ! isset( $by[ $slug ] ) ) {
			$results[] = array( 'slug' => $slug, 'title' => $slug, 'outcome' => 'skipped', 'message' => __( 'Not in the manifest.', 'cinewright' ), 'post_id' => 0, 'images' => array( 'mapped' => 0, 'unmapped' => array() ) );
			continue;
		}
		$row = $by[ $slug ];
		if ( ! $row['selectable'] ) {
			$results[] = array(
				'slug'    => $slug,
				'title'   => $row['title'],
				'outcome' => 'unchanged' === $row['action'] ? 'unchanged' : 'skipped',
				'message' => 'unchanged' === $row['action'] ? cw_importer_unchanged_message( $row ) : $row['reason'],
				'post_id' => (int) $row['post_id'],
				'images'  => $row['images'],
			);
			continue;
		}
		$results[] = cw_importer_apply( $row );
	}
	return array( 'ok' => true, 'error' => '', 'message' => '', 'results' => $results );
}

/**
 * Message for an entry that needs no change.
 *
 * @param array<string, mixed> $row Plan row.
 */
function cw_importer_unchanged_message( array $row ): string {
	$message = __( 'Unchanged: the page already has this content.', 'cinewright' );
	if ( $row['elementor'] ) {
		$message .= ' ' . __( 'Elementor must be deactivated for the new content to show on this page. The Elementor data was left in place.', 'cinewright' );
	}
	return $message;
}

// ---------------------------------------------------------------------------------------------
// Testimonials
// ---------------------------------------------------------------------------------------------

/**
 * Validates testimonial data: a list of title, quote, attribution, vimeo_id and poster.
 *
 * @param mixed $data Decoded content/testimonials.json.
 * @return array<int, array<string, mixed>>|WP_Error
 */
function cw_importer_validate_testimonials( $data ) {
	$fail = static function ( string $what ): WP_Error {
		return new WP_Error( 'cw_data', $what );
	};
	if ( ! is_array( $data ) || ! wp_is_numeric_array( $data ) || count( $data ) > 50 ) {
		return $fail( __( 'The testimonials file is not a list.', 'cinewright' ) );
	}
	$keys   = array( 'title', 'quote', 'attribution', 'vimeo_id', 'poster' );
	$titles = array();
	foreach ( $data as $i => $t ) {
		if ( ! is_array( $t ) || array_diff( array_keys( $t ), $keys ) || array_diff( $keys, array_keys( $t ) ) ) {
			/* translators: %d: item number. */
			return $fail( sprintf( __( 'Testimonial %d does not have the expected keys.', 'cinewright' ), $i + 1 ) );
		}
		foreach ( array( 'title', 'quote', 'attribution', 'vimeo_id' ) as $k ) {
			if ( ! is_string( $t[ $k ] ) ) {
				/* translators: 1: item number, 2: field. */
				return $fail( sprintf( __( 'Testimonial %1$d: %2$s must be text.', 'cinewright' ), $i + 1, $k ) );
			}
		}
		if ( '' === trim( $t['title'] ) || strlen( $t['title'] ) > 200 || strlen( $t['quote'] ) > 5000 || strlen( $t['attribution'] ) > 200 ) {
			/* translators: %d: item number. */
			return $fail( sprintf( __( 'Testimonial %d has an empty or too long field.', 'cinewright' ), $i + 1 ) );
		}
		if ( isset( $titles[ $t['title'] ] ) ) {
			/* translators: %d: item number. */
			return $fail( sprintf( __( 'Testimonial %d has the same title as an earlier one.', 'cinewright' ), $i + 1 ) );
		}
		$titles[ $t['title'] ] = true;
		if ( '' !== $t['vimeo_id'] && ! preg_match( '/^\d{5,12}$/', $t['vimeo_id'] ) ) {
			/* translators: %d: item number. */
			return $fail( sprintf( __( 'Testimonial %d: vimeo_id must be digits.', 'cinewright' ), $i + 1 ) );
		}
		if ( null !== $t['poster'] && ( ! is_string( $t['poster'] ) || ! preg_match( '#^https?://[^\s"<>]+$#i', $t['poster'] ) ) ) {
			/* translators: %d: item number. */
			return $fail( sprintf( __( 'Testimonial %d: poster must be an http or https URL.', 'cinewright' ), $i + 1 ) );
		}
	}
	return $data;
}

/**
 * Loads content/testimonials.json.
 *
 * @return array<int, array<string, mixed>>|WP_Error
 */
function cw_importer_testimonials_load() {
	$path = cw_importer_content_dir() . 'testimonials.json';
	if ( ! is_file( $path ) || filesize( $path ) > 262144 ) {
		return new WP_Error( 'cw_data', __( 'The testimonials file is missing or too large.', 'cinewright' ) );
	}
	$data = json_decode( (string) file_get_contents( $path ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
	return cw_importer_validate_testimonials( $data );
}

/**
 * Finds a testimonial by exact title among every status except trash.
 *
 * @param string $title Title.
 */
function cw_importer_find_testimonial( string $title ): ?WP_Post {
	$posts = get_posts(
		array(
			'post_type'        => 'cw_testimonial',
			'title'            => $title,
			'post_status'      => array( 'publish', 'draft', 'pending', 'private', 'future' ),
			'posts_per_page'   => 1,
			'orderby'          => 'ID',
			'order'            => 'ASC',
			'no_found_rows'    => true,
			'suppress_filters' => true,
		)
	);
	return $posts ? $posts[0] : null;
}

/**
 * Plans the testimonials: create a draft, or leave an existing one alone. Writes nothing.
 *
 * @param mixed $items Testimonial data, or null to load content/testimonials.json.
 * @return array<int, array<string, mixed>>|WP_Error
 */
function cw_importer_testimonials_plan( $items = null ) {
	$items = null === $items ? cw_importer_testimonials_load() : cw_importer_validate_testimonials( $items );
	if ( is_wp_error( $items ) ) {
		return $items;
	}
	if ( ! post_type_exists( 'cw_testimonial' ) ) {
		return new WP_Error( 'cw_data', __( 'The testimonial post type is not registered.', 'cinewright' ) );
	}
	$rows = array();
	foreach ( $items as $i => $t ) {
		$existing = cw_importer_find_testimonial( $t['title'] );
		$rows[]   = array(
			'title'   => $t['title'],
			'action'  => $existing ? 'unchanged' : 'create',
			'post_id' => $existing ? (int) $existing->ID : 0,
			'reason'  => $existing ? __( 'A testimonial with this title already exists and is left as it is.', 'cinewright' ) : '',
			'item'    => $t,
			'order'   => $i + 1,
		);
	}
	return $rows;
}

/**
 * Handles "Import testimonials": nonce, then capability, then drafts for titles that do not exist yet.
 *
 * @param array<string, mixed> $request Request data (the unslashed $_POST).
 * @param mixed                $items   Testimonial data, or null for the theme's file.
 * @return array<string, mixed> ok, error (nonce, capability, data), message, results.
 */
function cw_importer_testimonials_request( array $request, $items = null ): array {
	$nonce = isset( $request['_wpnonce'] ) && is_string( $request['_wpnonce'] ) ? $request['_wpnonce'] : '';
	if ( '' === $nonce || ! wp_verify_nonce( $nonce, 'cw_import_testimonials' ) ) {
		return array( 'ok' => false, 'error' => 'nonce', 'message' => __( 'The link has expired. Go back and try again.', 'cinewright' ), 'results' => array() );
	}
	if ( ! current_user_can( 'manage_options' ) ) {
		return array( 'ok' => false, 'error' => 'capability', 'message' => __( 'You do not have permission to import content.', 'cinewright' ), 'results' => array() );
	}
	$plan = cw_importer_testimonials_plan( $items );
	if ( is_wp_error( $plan ) ) {
		return array( 'ok' => false, 'error' => 'data', 'message' => $plan->get_error_message(), 'results' => array() );
	}
	$results = array();
	foreach ( $plan as $row ) {
		$result = array( 'title' => $row['title'], 'outcome' => 'unchanged', 'message' => $row['reason'], 'post_id' => $row['post_id'] );
		if ( 'create' === $row['action'] ) {
			$t  = $row['item'];
			$id = wp_insert_post(
				wp_slash(
					array(
						'post_type'    => 'cw_testimonial',
						'post_status'  => 'draft',
						'post_title'   => $t['title'],
						'post_content' => $t['quote'],
						'menu_order'   => $row['order'],
					)
				),
				true
			);
			if ( is_wp_error( $id ) || ! $id ) {
				$result['outcome'] = 'skipped';
				$result['message'] = is_wp_error( $id ) ? $id->get_error_message() : __( 'The draft could not be created.', 'cinewright' );
				$results[]         = $result;
				continue;
			}
			if ( '' !== $t['attribution'] ) {
				update_post_meta( $id, '_cw_attribution', sanitize_text_field( $t['attribution'] ) );
			}
			if ( '' !== $t['vimeo_id'] ) {
				update_post_meta( $id, '_cw_vimeo_id', $t['vimeo_id'] );
			}
			$notes = array( __( 'Created as a draft.', 'cinewright' ) );
			if ( ! empty( $t['poster'] ) ) {
				$poster = cw_importer_prepare_url( $t['poster'] );
				$att    = cw_importer_attachment_id( $poster );
				if ( $att ) {
					set_post_thumbnail( $id, $att );
				} else {
					$notes[] = __( 'The poster image is not in the Media Library; set it by hand.', 'cinewright' );
				}
			}
			$result['outcome'] = 'created';
			$result['post_id'] = (int) $id;
			$result['message'] = implode( ' ', $notes );
		}
		$results[] = $result;
	}
	return array( 'ok' => true, 'error' => '', 'message' => '', 'results' => $results );
}

/**
 * Points a cinewright.com uploads URL at this site's uploads folder.
 *
 * @param string $url URL.
 */
function cw_importer_prepare_url( string $url ): string {
	$base = untrailingslashit( (string) wp_get_upload_dir()['baseurl'] );
	return (string) preg_replace_callback(
		'#^https?://(?:www\.)?cinewright\.com/wp-content/uploads/#i',
		static function () use ( $base ) {
			return $base . '/';
		},
		$url
	);
}

// ---------------------------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------------------------

/**
 * Plain-language state of a plan row.
 *
 * @param array<string, mixed> $row Plan row.
 */
function cw_importer_state_label( array $row ): string {
	switch ( $row['action'] ) {
		case 'create':
			return __( 'Create draft', 'cinewright' );
		case 'update':
			return $row['content_diff'] ? __( 'Update content', 'cinewright' ) : __( 'Update template or meta only', 'cinewright' );
		case 'unchanged':
			return __( 'Unchanged', 'cinewright' );
	}
	return __( 'Skipped', 'cinewright' );
}

/**
 * Prints the result notices stored by the last import.
 */
function cw_importer_render_results(): void {
	if ( empty( $_GET['cw_done'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		return;
	}
	$key    = 'cw_import_result_' . get_current_user_id();
	$result = get_transient( $key );
	delete_transient( $key );
	if ( ! is_array( $result ) || empty( $result['results'] ) && ! empty( $result['ok'] ) ) {
		if ( is_array( $result ) && ! empty( $result['ok'] ) ) {
			echo '<div class="notice notice-info"><p>' . esc_html__( 'Nothing was selected, so nothing changed.', 'cinewright' ) . '</p></div>';
		}
		return;
	}
	if ( empty( $result['ok'] ) ) {
		echo '<div class="notice notice-error"><p>' . esc_html( (string) $result['message'] ) . '</p></div>';
		return;
	}
	echo '<div class="notice notice-info"><p><strong>' . esc_html__( 'Import result', 'cinewright' ) . '</strong></p><ul>';
	foreach ( $result['results'] as $r ) {
		$label = array(
			'created'   => __( 'Created', 'cinewright' ),
			'updated'   => __( 'Updated', 'cinewright' ),
			'unchanged' => __( 'Unchanged', 'cinewright' ),
			'skipped'   => __( 'Skipped', 'cinewright' ),
		);
		$title = (string) ( $r['title'] ?? $r['slug'] ?? '' );
		echo '<li><strong>' . esc_html( $title ) . '</strong>: ' . esc_html( $label[ $r['outcome'] ] ?? (string) $r['outcome'] ) . '. ' . esc_html( (string) $r['message'] );
		if ( ! empty( $r['images']['unmapped'] ) ) {
			echo '<br>' . esc_html__( 'Images kept by URL:', 'cinewright' ) . ' ' . esc_html( implode( ', ', array_map( 'esc_url_raw', $r['images']['unmapped'] ) ) );
		}
		if ( ! empty( $r['post_id'] ) && current_user_can( 'edit_post', (int) $r['post_id'] ) ) {
			echo ' <a href="' . esc_url( (string) get_edit_post_link( (int) $r['post_id'], 'raw' ) ) . '">' . esc_html__( 'Edit', 'cinewright' ) . '</a>';
		}
		echo '</li>';
	}
	echo '</ul></div>';
}

/**
 * Prints Appearance > Cinewright setup.
 *
 * @param mixed         $manifest Manifest data, or null for the theme's manifest (tests pass their own).
 * @param callable|null $reader   File reader, or null for the theme's files.
 */
function cw_importer_render_screen( $manifest = null, ?callable $reader = null ): void {
	echo '<div class="wrap"><h1>' . esc_html__( 'Cinewright setup', 'cinewright' ) . '</h1>';
	if ( ! current_user_can( 'manage_options' ) ) {
		echo '<p>' . esc_html__( 'You do not have permission to use this page.', 'cinewright' ) . '</p></div>';
		return;
	}
	cw_importer_render_results();
	echo '<p>' . esc_html__( 'Take a full backup first. This page shows what each import would do before anything is written. Only the pages you tick are changed. Pages that are ready are ticked for you. Pages marked "needs review" are not ticked: read the issues beside each one, and tick the ones you want. Pages that do not exist yet are created as drafts, never published. A page that exists keeps its status. When a page is updated, its previous content is kept as a revision.', 'cinewright' ) . '</p>';

	$plan = cw_importer_plan( $manifest, $reader );
	if ( is_wp_error( $plan ) ) {
		echo '<div class="notice notice-error"><p>' . esc_html( $plan->get_error_message() ) . '</p></div></div>';
		return;
	}

	echo '<h2>' . esc_html__( 'Pages and posts', 'cinewright' ) . '</h2>';
	echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
	echo '<input type="hidden" name="action" value="cw_import" />';
	echo '<input type="hidden" id="cw_import_nonce" name="_wpnonce" value="' . esc_attr( wp_create_nonce( 'cw_import' ) ) . '" />';
	wp_referer_field();
	echo '<table class="widefat striped"><thead><tr><th>' . esc_html__( 'Import', 'cinewright' ) . '</th><th>' . esc_html__( 'Page', 'cinewright' ) . '</th><th>' . esc_html__( 'Type', 'cinewright' ) . '</th><th>' . esc_html__( 'What would happen', 'cinewright' ) . '</th><th>' . esc_html__( 'Notes', 'cinewright' ) . '</th></tr></thead><tbody>';
	foreach ( $plan as $row ) {
		echo '<tr><td>';
		if ( $row['selectable'] ) {
			// Ready pages that do not exist yet are ticked. A page that needs review is never ticked for you.
			printf( '<input type="checkbox" name="cw_entries[]" value="%1$s"%2$s />', esc_attr( $row['slug'] ), ( 'create' === $row['action'] && ! $row['needs_review'] ) ? ' checked' : '' );
		}
		echo '</td><td><strong>' . esc_html( $row['title'] ) . '</strong><br><code>/' . esc_html( $row['slug'] ) . '/</code></td>';
		echo '<td>' . esc_html( $row['post_type'] ) . '</td>';
		echo '<td>' . esc_html( cw_importer_state_label( $row ) );
		if ( $row['post_id'] ) {
			echo ' (' . esc_html( $row['post_status'] ) . ')';
		}
		echo '</td><td>';
		$notes = array();
		if ( $row['reason'] ) {
			$notes[] = $row['reason'];
		}
		if ( $row['needs_review'] ) {
			/* translators: %s: list of issues. */
			$notes[] = sprintf( __( 'Needs review before you publish: %s.', 'cinewright' ), implode( '; ', $row['issues'] ) );
		}
		if ( $row['selectable'] || 'unchanged' === $row['action'] ) {
			if ( $row['images']['mapped'] || $row['images']['unmapped'] ) {
				/* translators: 1: images found in the Media Library, 2: images kept by URL. */
				$notes[] = sprintf( __( 'Images: %1$d in the Media Library, %2$d kept by URL.', 'cinewright' ), $row['images']['mapped'], count( $row['images']['unmapped'] ) );
			}
			if ( $row['elementor'] ) {
				$notes[] = __( 'Built with Elementor: Elementor must be deactivated for the new content to show.', 'cinewright' );
			}
		}
		$notes = array_merge( $notes, $row['notes'] );
		echo esc_html( implode( ' ', $notes ) ) . '</td></tr>';
	}
	echo '</tbody></table><p>';
	submit_button( __( 'Import selected', 'cinewright' ), 'primary', 'submit', false, array( 'id' => 'cw_import_submit' ) );
	echo '</p></form>';

	// Testimonials.
	echo '<h2>' . esc_html__( 'Testimonials', 'cinewright' ) . '</h2>';
	$tplan = cw_importer_testimonials_plan();
	if ( is_wp_error( $tplan ) ) {
		echo '<div class="notice notice-error"><p>' . esc_html( $tplan->get_error_message() ) . '</p></div></div>';
		return;
	}
	echo '<p>' . esc_html__( 'Creates the testimonials captured from the old home page as drafts. A testimonial whose title already exists is left alone. Publish them after you have checked them.', 'cinewright' ) . '</p>';
	echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
	echo '<input type="hidden" name="action" value="cw_import_testimonials" />';
	echo '<input type="hidden" id="cw_import_testimonials_nonce" name="_wpnonce" value="' . esc_attr( wp_create_nonce( 'cw_import_testimonials' ) ) . '" />';
	wp_referer_field( true );
	echo '<table class="widefat striped"><thead><tr><th>' . esc_html__( 'Title', 'cinewright' ) . '</th><th>' . esc_html__( 'What would happen', 'cinewright' ) . '</th></tr></thead><tbody>';
	foreach ( $tplan as $row ) {
		echo '<tr><td>' . esc_html( $row['title'] ) . '</td><td>' . esc_html( 'create' === $row['action'] ? __( 'Create draft', 'cinewright' ) : __( 'Unchanged', 'cinewright' ) ) . '</td></tr>';
	}
	echo '</tbody></table><p>';
	submit_button( __( 'Import testimonials', 'cinewright' ), 'secondary', 'submit', false, array( 'id' => 'cw_import_testimonials_submit' ) );
	echo '</p></form></div>';
}
