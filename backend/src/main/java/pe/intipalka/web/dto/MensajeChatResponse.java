package pe.intipalka.web.dto;

import pe.intipalka.web.model.MensajeChat;

public record MensajeChatResponse(
        String id,
        String sender,
        String author,
        String text,
        String time
) {
    public static MensajeChatResponse from(MensajeChat c) {
        return new MensajeChatResponse(
                c.getId(),
                c.getSender(),
                c.getAuthor(),
                c.getText(),
                c.getTime()
        );
    }
}
