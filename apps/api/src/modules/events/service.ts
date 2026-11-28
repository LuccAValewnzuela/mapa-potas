import { isActiveAdmin } from "../../lib/authorization";
import { AppError, isUniqueViolation } from "../../lib/errors";
import { deleteFile } from "../../lib/storage";
import type { SessionUser } from "../auth/models/session-user";
import { PlacesService } from "../places/service";
import { PhotosRepository } from "../photos/repository";
import type { CreateCommentInput, CreateEventInput, UpdateEventInput } from "./models/event-input";
import type { EventQuery } from "./models/event-query";
import { EventsRepository } from "./repository";

export class EventsService {
  static async getEvents(query: EventQuery, actor?: SessionUser | null) {
    if (query.includeInactive === true && !isActiveAdmin(actor)) {
      throw new AppError(403, "forbidden", "Admin only");
    }
    return EventsRepository.getEvents(query);
  }

  static async getEventById(id: string, options: { includeInactive?: boolean } = {}) {
    const [event] = await EventsRepository.getEvents({
      id,
      includeInactive: options.includeInactive === true,
    });
    if (!event) throw new AppError(404, "event_not_found", "Event not found");
    return event;
  }

  static async getEventForActor(id: string, actor?: SessionUser | null) {
    return EventsService.getEventById(id, { includeInactive: isActiveAdmin(actor) });
  }

  static async getEventDetail(id: string, actor?: SessionUser | null) {
    const event = await EventsService.getEventForActor(id, actor);
    const [comments, photoIds, photos] = await Promise.all([
      EventsRepository.getCommentsByEventId(id),
      EventsRepository.getPhotoIdsByEventId(id),
      PhotosRepository.getPhotosByEventId(id),
    ]);

    return { ...event, comments, photoIds, photos };
  }

  static async createEvent(eventData: CreateEventInput, actor: SessionUser) {
    if(actor.role !== "admin" && actor.id !== eventData.userId) {
      throw new AppError(403, "forbidden", "You can only add your own events");
    }
    if (eventData.placeId) {
      await PlacesService.getPlaceById(eventData.placeId);
    }
    try {
      const result = await EventsRepository.createEvent(eventData);
      if (!result) throw new AppError(500, "internal_error", "Could not create event");
      return EventsService.getEventForActor(result.id, actor);
    } catch(error) {
      if(isUniqueViolation(error)) throw new AppError(409, "event_exists", "The same user already has a pota");
      throw error;
    }

  }

  static async updateEvent(eventId: string, actor: SessionUser, updatedEvent: UpdateEventInput) {
    const event = await EventsService.getEventById(eventId);
    if (event.userId !== actor.id) {
      throw new AppError(403, "forbidden", "You can only edit your own events");
    }
    if (updatedEvent.placeId) {
      await PlacesService.getPlaceById(updatedEvent.placeId);
    }

    const updated = await EventsRepository.updateEvent(eventId, updatedEvent);
    if (!updated) throw new AppError(404, "event_not_found", "Event not found");

    return EventsService.getEventById(eventId);
  }

  static async deleteEvent(eventId: string, actor: SessionUser) {
    const event = await EventsService.getEventById(eventId);
    if (event.userId !== actor.id) {
      throw new AppError(403, "forbidden", "You can only delete your own events");
    }

    const storageKeys = await EventsRepository.getPhotoStorageKeysByEventId(eventId);
    const deleted = await EventsRepository.deleteEvent(eventId);
    if (!deleted) throw new AppError(404, "event_not_found", "Event not found");

    const results = await Promise.allSettled(storageKeys.map((storageKey) => deleteFile(storageKey)));
    for (const result of results) {
      if (result.status === "rejected") {
        console.error("Failed to delete event photo file", result.reason);
      }
    }
  }

  static async createComment(commentData: CreateCommentInput, actor: SessionUser) {
    await EventsService.getEventForActor(commentData.eventId, actor);

    if (commentData.parentId) {
      const parent = await EventsRepository.getCommentById(commentData.parentId);
      if (!parent || parent.eventId !== commentData.eventId) {
        throw new AppError(404, "parent_comment_not_found", "Parent comment not found");
      }
      if (parent.parentId !== null) {
        throw new AppError(
          400,
          "invalid_parent_comment",
          "Replies can only be added to top-level comments",
        );
      }
    }

    const result = await EventsRepository.createComment(commentData);
    if (!result) throw new AppError(500, "internal_error", "Could not create comment");

    const comment = await EventsRepository.getCommentById(result.id);
    if (!comment) throw new AppError(500, "internal_error", "Could not create comment");

    return comment;
  }

  static async deleteComment(commentId: string, actor: SessionUser) {
    const comment = await EventsRepository.getCommentById(commentId);
    if (!comment) throw new AppError(404, "comment_not_found", "Comment not found");

    if (!isActiveAdmin(actor)) {
      throw new AppError(403, "forbidden", "Admin only");
    }

    const deleted = await EventsRepository.deleteComment(commentId);
    if (!deleted) throw new AppError(404, "comment_not_found", "Comment not found");
  }
}
