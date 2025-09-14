import WPAPI from 'wpapi';
import axios from 'axios';

interface WordPressPost {
  id?: number;
  title: string;
  content: string;
  excerpt?: string;
  status: 'publish' | 'draft' | 'pending' | 'private';
  slug?: string;
  author?: number;
  categories?: number[];
  tags?: number[];
  featured_media?: number;
  meta?: any;
  date?: string;
  modified?: string;
  link?: string;
}

interface WordPressMedia {
  id?: number;
  title?: string;
  caption?: string;
  alt_text?: string;
  description?: string;
  media_type?: string;
  mime_type?: string;
  source_url?: string;
  link?: string;
  date?: string;
}

interface WordPressCategory {
  id?: number;
  name: string;
  slug?: string;
  description?: string;
  parent?: number;
  count?: number;
}

interface WordPressTag {
  id?: number;
  name: string;
  slug?: string;
  description?: string;
  count?: number;
}

interface WordPressUser {
  id?: number;
  username?: string;
  name?: string;
  email?: string;
  url?: string;
  description?: string;
  avatar_urls?: {
    '24': string;
    '48': string;
    '96': string;
  };
  roles?: string[];
}

interface WordPressAnalytics {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  totalCategories: number;
  totalTags: number;
  postsPerCategory: Array<{ category: string; count: number }>;
  recentPosts: WordPressPost[];
  popularCategories: WordPressCategory[];
  authorStats: Array<{ author: string; postCount: number }>;
}

class WordPressAPIService {
  private wp: any;
  private siteUrl: string;
  private username: string;
  private applicationPassword: string;
  private isAuthenticated: boolean = false;

  constructor() {
    this.siteUrl = import.meta.env.VITE_WORDPRESS_URL || '';
    this.username = import.meta.env.VITE_WORDPRESS_USERNAME || '';
    this.applicationPassword = import.meta.env.VITE_WORDPRESS_APP_PASSWORD || '';

    if (this.siteUrl) {
      this.initializeClient();
    }
  }

  private initializeClient() {
    try {
      this.wp = new WPAPI({
        endpoint: `${this.siteUrl}/wp-json`,
        username: this.username,
        password: this.applicationPassword
      });

      this.isAuthenticated = !!(this.username && this.applicationPassword);
    } catch (error) {
      console.error('Error initializing WordPress client:', error);
    }
  }

  // Create Post
  async createPost(post: WordPressPost): Promise<WordPressPost> {
    try {
      if (!this.isAuthenticated) {
        throw new Error('WordPress authentication required');
      }

      const newPost = await this.wp.posts().create({
        title: post.title,
        content: post.content,
        excerpt: post.excerpt,
        status: post.status,
        slug: post.slug,
        categories: post.categories,
        tags: post.tags,
        featured_media: post.featured_media,
        meta: post.meta
      });

      return this.formatPost(newPost);
    } catch (error) {
      console.error('Error creating WordPress post:', error);
      throw error;
    }
  }

  // Update Post
  async updatePost(postId: number, updates: Partial<WordPressPost>): Promise<WordPressPost> {
    try {
      if (!this.isAuthenticated) {
        throw new Error('WordPress authentication required');
      }

      const updatedPost = await this.wp.posts().id(postId).update(updates);
      return this.formatPost(updatedPost);
    } catch (error) {
      console.error('Error updating WordPress post:', error);
      throw error;
    }
  }

  // Get Post
  async getPost(postId: number): Promise<WordPressPost> {
    try {
      const post = await this.wp.posts().id(postId).get();
      return this.formatPost(post);
    } catch (error) {
      console.error('Error fetching WordPress post:', error);
      throw error;
    }
  }

  // Get Posts
  async getPosts(options: {
    perPage?: number;
    page?: number;
    status?: string;
    categories?: number[];
    tags?: number[];
    author?: number;
    orderby?: string;
    order?: 'asc' | 'desc';
  } = {}): Promise<WordPressPost[]> {
    try {
      const query = this.wp.posts();

      if (options.perPage) query.perPage(options.perPage);
      if (options.page) query.page(options.page);
      if (options.status) query.status(options.status);
      if (options.categories) query.categories(options.categories);
      if (options.tags) query.tags(options.tags);
      if (options.author) query.author(options.author);
      if (options.orderby) query.orderby(options.orderby);
      if (options.order) query.order(options.order);

      const posts = await query.get();
      return posts.map((post: any) => this.formatPost(post));
    } catch (error) {
      console.error('Error fetching WordPress posts:', error);
      throw error;
    }
  }

  // Delete Post
  async deletePost(postId: number, force: boolean = false): Promise<boolean> {
    try {
      if (!this.isAuthenticated) {
        throw new Error('WordPress authentication required');
      }

      await this.wp.posts().id(postId).delete({ force });
      return true;
    } catch (error) {
      console.error('Error deleting WordPress post:', error);
      throw error;
    }
  }

  // Upload Media
  async uploadMedia(file: File | Buffer, options: {
    title?: string;
    caption?: string;
    alt_text?: string;
    description?: string;
  } = {}): Promise<WordPressMedia> {
    try {
      if (!this.isAuthenticated) {
        throw new Error('WordPress authentication required');
      }

      const media = await this.wp.media()
        .file(file)
        .create({
          title: options.title,
          caption: options.caption,
          alt_text: options.alt_text,
          description: options.description
        });

      return this.formatMedia(media);
    } catch (error) {
      console.error('Error uploading media to WordPress:', error);
      throw error;
    }
  }

  // Get Media
  async getMedia(mediaId: number): Promise<WordPressMedia> {
    try {
      const media = await this.wp.media().id(mediaId).get();
      return this.formatMedia(media);
    } catch (error) {
      console.error('Error fetching WordPress media:', error);
      throw error;
    }
  }

  // Get All Media
  async getAllMedia(options: {
    perPage?: number;
    page?: number;
    media_type?: string;
    mime_type?: string;
  } = {}): Promise<WordPressMedia[]> {
    try {
      const query = this.wp.media();

      if (options.perPage) query.perPage(options.perPage);
      if (options.page) query.page(options.page);
      if (options.media_type) query.param('media_type', options.media_type);
      if (options.mime_type) query.param('mime_type', options.mime_type);

      const media = await query.get();
      return media.map((item: any) => this.formatMedia(item));
    } catch (error) {
      console.error('Error fetching WordPress media:', error);
      throw error;
    }
  }

  // Get Categories
  async getCategories(options: {
    perPage?: number;
    page?: number;
    parent?: number;
    orderby?: string;
    order?: 'asc' | 'desc';
  } = {}): Promise<WordPressCategory[]> {
    try {
      const query = this.wp.categories();

      if (options.perPage) query.perPage(options.perPage);
      if (options.page) query.page(options.page);
      if (options.parent !== undefined) query.parent(options.parent);
      if (options.orderby) query.orderby(options.orderby);
      if (options.order) query.order(options.order);

      const categories = await query.get();
      return categories.map((cat: any) => this.formatCategory(cat));
    } catch (error) {
      console.error('Error fetching WordPress categories:', error);
      throw error;
    }
  }

  // Create Category
  async createCategory(category: WordPressCategory): Promise<WordPressCategory> {
    try {
      if (!this.isAuthenticated) {
        throw new Error('WordPress authentication required');
      }

      const newCategory = await this.wp.categories().create({
        name: category.name,
        slug: category.slug,
        description: category.description,
        parent: category.parent
      });

      return this.formatCategory(newCategory);
    } catch (error) {
      console.error('Error creating WordPress category:', error);
      throw error;
    }
  }

  // Get Tags
  async getTags(options: {
    perPage?: number;
    page?: number;
    orderby?: string;
    order?: 'asc' | 'desc';
  } = {}): Promise<WordPressTag[]> {
    try {
      const query = this.wp.tags();

      if (options.perPage) query.perPage(options.perPage);
      if (options.page) query.page(options.page);
      if (options.orderby) query.orderby(options.orderby);
      if (options.order) query.order(options.order);

      const tags = await query.get();
      return tags.map((tag: any) => this.formatTag(tag));
    } catch (error) {
      console.error('Error fetching WordPress tags:', error);
      throw error;
    }
  }

  // Create Tag
  async createTag(tag: WordPressTag): Promise<WordPressTag> {
    try {
      if (!this.isAuthenticated) {
        throw new Error('WordPress authentication required');
      }

      const newTag = await this.wp.tags().create({
        name: tag.name,
        slug: tag.slug,
        description: tag.description
      });

      return this.formatTag(newTag);
    } catch (error) {
      console.error('Error creating WordPress tag:', error);
      throw error;
    }
  }

  // Get Users
  async getUsers(options: {
    perPage?: number;
    page?: number;
    roles?: string[];
    orderby?: string;
    order?: 'asc' | 'desc';
  } = {}): Promise<WordPressUser[]> {
    try {
      const query = this.wp.users();

      if (options.perPage) query.perPage(options.perPage);
      if (options.page) query.page(options.page);
      if (options.roles) query.roles(options.roles);
      if (options.orderby) query.orderby(options.orderby);
      if (options.order) query.order(options.order);

      const users = await query.get();
      return users.map((user: any) => this.formatUser(user));
    } catch (error) {
      console.error('Error fetching WordPress users:', error);
      throw error;
    }
  }

  // Search Posts
  async searchPosts(searchTerm: string, options: {
    perPage?: number;
    page?: number;
  } = {}): Promise<WordPressPost[]> {
    try {
      const query = this.wp.posts().search(searchTerm);

      if (options.perPage) query.perPage(options.perPage);
      if (options.page) query.page(options.page);

      const posts = await query.get();
      return posts.map((post: any) => this.formatPost(post));
    } catch (error) {
      console.error('Error searching WordPress posts:', error);
      throw error;
    }
  }

  // Get Site Analytics
  async getSiteAnalytics(): Promise<WordPressAnalytics> {
    try {
      const [posts, categories, tags, users] = await Promise.all([
        this.getPosts({ perPage: 100 }),
        this.getCategories({ perPage: 100 }),
        this.getTags({ perPage: 100 }),
        this.getUsers({ perPage: 100 })
      ]);

      // Count posts by status
      const publishedPosts = posts.filter(p => p.status === 'publish').length;
      const draftPosts = posts.filter(p => p.status === 'draft').length;

      // Count posts per category
      const categoryPostCount: { [key: string]: number } = {};
      categories.forEach(cat => {
        if (cat.name) {
          categoryPostCount[cat.name] = cat.count || 0;
        }
      });

      const postsPerCategory = Object.entries(categoryPostCount)
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count);

      // Get recent posts
      const recentPosts = posts
        .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
        .slice(0, 10);

      // Get popular categories
      const popularCategories = categories
        .sort((a, b) => (b.count || 0) - (a.count || 0))
        .slice(0, 5);

      // Count posts per author
      const authorPostCount: { [key: string]: number } = {};
      posts.forEach(post => {
        if (post.author) {
          authorPostCount[post.author] = (authorPostCount[post.author] || 0) + 1;
        }
      });

      const authorStats = await Promise.all(
        Object.entries(authorPostCount).map(async ([authorId, postCount]) => {
          try {
            const user = users.find(u => u.id === parseInt(authorId));
            return {
              author: user?.name || `Author ${authorId}`,
              postCount
            };
          } catch {
            return {
              author: `Author ${authorId}`,
              postCount
            };
          }
        })
      );

      return {
        totalPosts: posts.length,
        publishedPosts,
        draftPosts,
        totalCategories: categories.length,
        totalTags: tags.length,
        postsPerCategory,
        recentPosts,
        popularCategories,
        authorStats: authorStats.sort((a, b) => b.postCount - a.postCount)
      };
    } catch (error) {
      console.error('Error getting WordPress analytics:', error);
      throw error;
    }
  }

  // Format Post
  private formatPost(post: any): WordPressPost {
    return {
      id: post.id,
      title: post.title?.rendered || post.title,
      content: post.content?.rendered || post.content,
      excerpt: post.excerpt?.rendered || post.excerpt,
      status: post.status,
      slug: post.slug,
      author: post.author,
      categories: post.categories,
      tags: post.tags,
      featured_media: post.featured_media,
      meta: post.meta,
      date: post.date,
      modified: post.modified,
      link: post.link
    };
  }

  // Format Media
  private formatMedia(media: any): WordPressMedia {
    return {
      id: media.id,
      title: media.title?.rendered || media.title,
      caption: media.caption?.rendered || media.caption,
      alt_text: media.alt_text,
      description: media.description?.rendered || media.description,
      media_type: media.media_type,
      mime_type: media.mime_type,
      source_url: media.source_url || media.media_details?.sizes?.full?.source_url,
      link: media.link,
      date: media.date
    };
  }

  // Format Category
  private formatCategory(category: any): WordPressCategory {
    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      parent: category.parent,
      count: category.count
    };
  }

  // Format Tag
  private formatTag(tag: any): WordPressTag {
    return {
      id: tag.id,
      name: tag.name,
      slug: tag.slug,
      description: tag.description,
      count: tag.count
    };
  }

  // Format User
  private formatUser(user: any): WordPressUser {
    return {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      url: user.url,
      description: user.description,
      avatar_urls: user.avatar_urls,
      roles: user.roles
    };
  }

  // Validate Connection
  async validateConnection(): Promise<boolean> {
    try {
      if (!this.siteUrl) {
        return false;
      }

      // Try to fetch posts to validate connection
      await this.getPosts({ perPage: 1 });
      return true;
    } catch (error) {
      console.error('Invalid WordPress connection:', error);
      return false;
    }
  }

  // Validate Authentication
  async validateAuthentication(): Promise<boolean> {
    try {
      if (!this.isAuthenticated) {
        return false;
      }

      // Try to fetch current user to validate authentication
      await this.wp.users().me().get();
      return true;
    } catch (error) {
      console.error('Invalid WordPress authentication:', error);
      return false;
    }
  }

  // Bulk Operations

  // Bulk Create Posts
  async bulkCreatePosts(posts: WordPressPost[]): Promise<WordPressPost[]> {
    try {
      if (!this.isAuthenticated) {
        throw new Error('WordPress authentication required');
      }

      const createdPosts = await Promise.all(
        posts.map(post => this.createPost(post))
      );

      return createdPosts;
    } catch (error) {
      console.error('Error bulk creating WordPress posts:', error);
      throw error;
    }
  }

  // Bulk Update Posts
  async bulkUpdatePosts(updates: Array<{ id: number; updates: Partial<WordPressPost> }>): Promise<WordPressPost[]> {
    try {
      if (!this.isAuthenticated) {
        throw new Error('WordPress authentication required');
      }

      const updatedPosts = await Promise.all(
        updates.map(({ id, updates }) => this.updatePost(id, updates))
      );

      return updatedPosts;
    } catch (error) {
      console.error('Error bulk updating WordPress posts:', error);
      throw error;
    }
  }

  // Import Content from External Source
  async importContent(content: {
    title: string;
    body: string;
    categories?: string[];
    tags?: string[];
    status?: 'publish' | 'draft';
  }): Promise<WordPressPost> {
    try {
      // Find or create categories
      const categoryIds: number[] = [];
      if (content.categories) {
        for (const catName of content.categories) {
          const existingCats = await this.getCategories();
          let category = existingCats.find(c => c.name === catName);

          if (!category) {
            category = await this.createCategory({ name: catName });
          }

          if (category.id) {
            categoryIds.push(category.id);
          }
        }
      }

      // Find or create tags
      const tagIds: number[] = [];
      if (content.tags) {
        for (const tagName of content.tags) {
          const existingTags = await this.getTags();
          let tag = existingTags.find(t => t.name === tagName);

          if (!tag) {
            tag = await this.createTag({ name: tagName });
          }

          if (tag.id) {
            tagIds.push(tag.id);
          }
        }
      }

      // Create the post
      return await this.createPost({
        title: content.title,
        content: content.body,
        status: content.status || 'draft',
        categories: categoryIds,
        tags: tagIds
      });
    } catch (error) {
      console.error('Error importing content to WordPress:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const wordpressApiService = new WordPressAPIService();

// Export class for testing
export default WordPressAPIService;