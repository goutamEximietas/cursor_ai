'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface: any, Sequelize: any) {
        await queryInterface.addColumn('Interviews', 'googleMeetEventId', {
            type: Sequelize.STRING,
            allowNull: true,
        });
    },

    async down(queryInterface: any, Sequelize: any) {
        await queryInterface.removeColumn('Interviews', 'googleMeetEventId');
    }
};