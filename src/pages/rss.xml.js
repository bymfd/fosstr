import { getCollection } from 'astro:content';
import rss from '@astrojs/rss';
import { SITE_DESCRIPTION, SITE_TITLE } from '../consts';

export async function GET(context) {
	const posts = await getCollection('blog', (post) => !post.data.draft);
	return rss({
		title: SITE_TITLE,
		description: SITE_DESCRIPTION,
		site: context.site,
		items: posts
			.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())
			.map((post) => ({
				title: post.data.title,
				description: post.data.description,
				pubDate: post.data.pubDate,
				updatedDate: post.data.updatedDate,
				categories: [
					...(post.data.type === 'project' ? ['proje'] : []),
					...(post.data.tags ?? []),
				],
				link: `/${post.data.type === 'project' ? 'projects' : 'blog'}/${post.id}/`,
			})),
	});
}
