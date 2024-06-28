'use strict';

module.exports = {
    up: async (queryInterface: any, Sequelize: any) => {
        // Update message from string to text
        await queryInterface.changeColumn('Supports', 'message', {
            type: Sequelize.TEXT,
        });
    },

    down: async (queryInterface: any, Sequelize: any) => {

        await queryInterface.changeColumn('Supports', 'message', {
            type: Sequelize.STRING,
        });
    },
};
