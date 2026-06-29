import { Injectable, NotFoundException } from '@nestjs/common';
import { Priority, Role, TicketStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AddTicketCommentDto, CreateTicketDto } from './dto';

const FIRST_RESPONSE_ROLES = new Set<Role>([Role.ADMIN, Role.TECHNICIAN, Role.MANAGER]);

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: { status?: string; priority?: string; q?: string }) {
    return this.prisma.ticket.findMany({
      where: {
        status: filters.status as TicketStatus | undefined,
        priority: filters.priority as Priority | undefined,
        OR: filters.q
          ? [
              { title: { contains: filters.q, mode: 'insensitive' } },
              { description: { contains: filters.q, mode: 'insensitive' } },
              { affectedSystem: { contains: filters.q, mode: 'insensitive' } },
            ]
          : undefined,
      },
      include: {
        requester: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        department: true,
        category: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async findOne(id: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: {
        requester: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        department: true,
        category: true,
        comments: {
          include: { user: { select: { id: true, name: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
        auditLogs: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Chamado não encontrado.');
    }

    return ticket;
  }

  async create(dto: CreateTicketDto, requesterId: string) {
    const priority = dto.priority || Priority.MEDIUM;
    const sla = await this.getSlaDates(priority);

    const ticket = await this.prisma.ticket.create({
      data: {
        title: dto.title,
        description: dto.description,
        priority,
        type: dto.type,
        environment: dto.environment,
        affectedSystem: dto.affectedSystem,
        origin: dto.origin,
        requesterId,
        assigneeId: dto.assigneeId,
        departmentId: dto.departmentId,
        categoryId: dto.categoryId,
        slaResponseDueAt: sla.responseDueAt,
        slaResolutionDueAt: sla.resolutionDueAt,
        auditLogs: {
          create: {
            action: 'TICKET_CREATED',
            newValue: `Chamado criado com prioridade ${priority}`,
            userId: requesterId,
          },
        },
      },
      include: {
        requester: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        department: true,
        category: true,
      },
    });

    return ticket;
  }

  async updateStatus(id: string, status: TicketStatus, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });

    if (!ticket) {
      throw new NotFoundException('Chamado não encontrado.');
    }

    const now = new Date();

    const updatedTicket = await this.prisma.ticket.update({
      where: { id },
      data: {
        status,
        resolvedAt: status === TicketStatus.RESOLVED ? now : ticket.resolvedAt,
        closedAt: status === TicketStatus.CLOSED ? now : ticket.closedAt,
        auditLogs: {
          create: {
            action: 'STATUS_CHANGED',
            oldValue: ticket.status,
            newValue: status,
            userId,
          },
        },
      },
      include: {
        requester: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        department: true,
        category: true,
      },
    });

    return updatedTicket;
  }

  async assign(id: string, assigneeId: string, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });

    if (!ticket) {
      throw new NotFoundException('Chamado não encontrado.');
    }

    return this.prisma.ticket.update({
      where: { id },
      data: {
        assigneeId,
        status: ticket.status === TicketStatus.OPEN ? TicketStatus.TRIAGE : ticket.status,
        auditLogs: {
          create: {
            action: 'ASSIGNEE_CHANGED',
            oldValue: ticket.assigneeId,
            newValue: assigneeId,
            userId,
          },
        },
      },
      include: {
        requester: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async addComment(id: string, dto: AddTicketCommentDto, userId: string, role: Role) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });

    if (!ticket) {
      throw new NotFoundException('Chamado não encontrado.');
    }

    const isFirstPublicTechResponse =
      !dto.isInternal &&
      !ticket.firstResponseAt &&
      FIRST_RESPONSE_ROLES.has(role);

    const [comment] = await this.prisma.$transaction([
      this.prisma.ticketComment.create({
        data: {
          ticketId: id,
          userId,
          body: dto.body,
          isInternal: dto.isInternal || false,
        },
        include: { user: { select: { id: true, name: true, role: true } } },
      }),
      this.prisma.ticket.update({
        where: { id },
        data: {
          firstResponseAt: isFirstPublicTechResponse ? new Date() : ticket.firstResponseAt,
          auditLogs: {
            create: {
              action: dto.isInternal ? 'INTERNAL_NOTE_ADDED' : 'PUBLIC_COMMENT_ADDED',
              newValue: dto.body.substring(0, 200),
              userId,
            },
          },
        },
      }),
    ]);

    return comment;
  }

  private async getSlaDates(priority: Priority) {
    const rule = await this.prisma.slaRule.findUnique({ where: { priority } });

    const responseMinutes = rule?.responseTimeMinutes || 480;
    const resolutionMinutes = rule?.resolutionTimeMinutes || 2880;
    const now = Date.now();

    return {
      responseDueAt: new Date(now + responseMinutes * 60 * 1000),
      resolutionDueAt: new Date(now + resolutionMinutes * 60 * 1000),
    };
  }
}
